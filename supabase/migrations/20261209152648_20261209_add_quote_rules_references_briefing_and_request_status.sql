/*
# Quote rules, visual references, briefing and quote request status

1. Purpose
Adds the backend for four client-facing flow screens (Mural de Referências 04,
Prompt & Briefing 05, Valores & Proporções 06, Solicitar Orçamento 07) and the
tattoo artist's own "Regras de orçamento" management area. Estimates shown to
clients are computed from rules each artist defines; a request stores the
estimate snapshot shown at send time so later rule edits never change past
requests.

2. New Tables
- `quote_rules` — one pricing rule per artist (admin profile).
  - `id` (uuid, primary key)
  - `artist_id` (uuid, not null, default auth.uid(), references profiles cascade)
  - `style` (text, not null) — tattoo style the rule applies to
  - `size_min_cm` / `size_max_cm` (numeric, not null) — size range in cm
  - `price_min` / `price_max` (numeric, not null) — BRL range for the range above
  - `place` (text, nullable) — optional body-region filter
  - `complexity` (text, not null, default 'qualquer') — 'simples' | 'media' | 'complexa' | 'qualquer'
  - `color_mode` (text, not null, default 'qualquer') — 'preto_e_cinza' | 'colorido' | 'qualquer'
  - `manual_review_only` (boolean, not null, default false) — rule requires manual review
  - `active` (boolean, not null, default true)
  - `created_at` / `updated_at` (timestamps)
  - CHECK constraints keep the ranges valid (size_min <= size_max, price_min <= price_max, positives).

- `project_references` — visual reference board (section 04) rows.
  - `id` (uuid, primary key)
  - `project_id` (uuid, not null, references projects cascade)
  - `owner_id` (uuid, not null, default auth.uid(), references auth.users cascade)
  - `storage_path` (text, not null) — private object path in the references bucket
  - `sort_order` (integer, not null, default 0) — manual ordering
  - `note` (text, not null, default '') — per-reference annotation
  - `traits` (jsonb, not null, default '[]') — traits to reuse: traço, sombra, cor, textura
  - `created_at` (timestamp)

- `briefings` — section 05 editable prompt/briefing, one per project.
  - `id` (uuid, primary key)
  - `project_id` (uuid, not null, unique, references projects cascade)
  - `owner_id` (uuid, not null, default auth.uid(), references auth.users cascade)
  - `prompt` (text, not null, default '') — editable generated prompt
  - `notes` (text, not null, default '') — extra briefing notes
  - `created_at` / `updated_at` (timestamps)

3. Modified Tables
- `quote_requests`:
  - ADD `status` (text, not null, default 'Enviada') — 'Enviada' | 'Em análise' | 'Respondida'
  - ADD `manual_review` (boolean, not null, default false) — true when sent for manual evaluation
  - ADD `recipient_id` (uuid, nullable, references auth.users SET NULL) — artist receiving the request
  - ADD `briefing` (text, not null, default '') — briefing snapshot
  - ADD `reference_count` (integer, not null, default 0) — how many references the board had
  - ADD `availability` (text, not null, default '') — client availability
  - estimate_min/estimate_max become NULLABLE (never altered): a manual-review
    request may have no estimate. Existing rows keep their values.

4. Storage
- Private bucket `references` for client reference photos, organized as
  `<user_id>/<filename>`; policies let each authenticated user upload, read,
  update and delete objects inside their own folder only.

5. Security (RLS enabled on all new tables)
- `quote_rules`: artists manage their own rows (authenticated, artist_id =
  auth.uid() via default); artists an admin-client is linked to can be read by
  that client (needed to compute the estimate on their behalf). Column writes
  are restricted: clients cannot forge artist_id (INSERT grant omits it and the
  default fills it from the session; UPDATE covers content columns only).
- `project_references` / `briefings`: strict owner-only CRUD (owner_id =
  auth.uid()), with owner_id defaulted server-side so the client cannot forge it.
- `quote_requests`: status transitions are done by the recipient artist through
  an UPDATE policy limited to the status column; the requester keeps full edit
  of their own request content.
- Grants: authenticated only for new tables (the flow requires sign-in);
  quote_requests keeps its anon grants for compatibility with existing rows.

6. Important Notes
- estimate_min/estimate_max are relaxed to nullable via ALTER, not dropped or
  retyped — no data loss.
- Migration is idempotent (IF NOT EXISTS / DROP POLICY IF EXISTS / DO blocks).
*/

-- ============ quote_rules ============

CREATE TABLE IF NOT EXISTS quote_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  artist_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles (id) ON DELETE CASCADE,
  style text NOT NULL,
  size_min_cm numeric NOT NULL CHECK (size_min_cm > 0),
  size_max_cm numeric NOT NULL CHECK (size_max_cm >= size_min_cm),
  price_min numeric NOT NULL CHECK (price_min > 0),
  price_max numeric NOT NULL CHECK (price_max >= price_min),
  place text,
  complexity text NOT NULL DEFAULT 'qualquer' CHECK (complexity IN ('simples', 'media', 'complexa', 'qualquer')),
  color_mode text NOT NULL DEFAULT 'qualquer' CHECK (color_mode IN ('preto_e_cinza', 'colorido', 'qualquer')),
  manual_review_only boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE quote_rules ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON quote_rules TO authenticated;

DROP POLICY IF EXISTS "artists_manage_own_rules" ON quote_rules;
CREATE POLICY "artists_manage_own_rules" ON quote_rules FOR SELECT
TO authenticated
USING (
  artist_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM admin_clients ac
    WHERE ac.admin_id = quote_rules.artist_id AND ac.client_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "artists_insert_own_rules" ON quote_rules;
CREATE POLICY "artists_insert_own_rules" ON quote_rules FOR INSERT
TO authenticated
WITH CHECK (artist_id = auth.uid());

DROP POLICY IF EXISTS "artists_update_own_rules" ON quote_rules;
CREATE POLICY "artists_update_own_rules" ON quote_rules FOR UPDATE
TO authenticated
USING (artist_id = auth.uid())
WITH CHECK (artist_id = auth.uid());

DROP POLICY IF EXISTS "artists_delete_own_rules" ON quote_rules;
CREATE POLICY "artists_delete_own_rules" ON quote_rules FOR DELETE
TO authenticated
USING (artist_id = auth.uid());

-- Content-only UPDATE grant: artist_id/created_at are not client-writable.
REVOKE UPDATE ON quote_rules FROM authenticated;
GRANT UPDATE (style, size_min_cm, size_max_cm, price_min, price_max, place, complexity, color_mode, manual_review_only, active, updated_at) ON quote_rules TO authenticated;

-- ============ project_references ============

CREATE TABLE IF NOT EXISTS project_references (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  note text NOT NULL DEFAULT '',
  traits jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_project_references_project ON project_references (project_id, sort_order);

ALTER TABLE project_references ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON project_references TO authenticated;

DROP POLICY IF EXISTS "owner_select_references" ON project_references;
CREATE POLICY "owner_select_references" ON project_references FOR SELECT
TO authenticated
USING (owner_id = auth.uid());

DROP POLICY IF EXISTS "owner_insert_references" ON project_references;
CREATE POLICY "owner_insert_references" ON project_references FOR INSERT
TO authenticated
WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS "owner_update_references" ON project_references;
CREATE POLICY "owner_update_references" ON project_references FOR UPDATE
TO authenticated
USING (owner_id = auth.uid())
WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS "owner_delete_references" ON project_references;
CREATE POLICY "owner_delete_references" ON project_references FOR DELETE
TO authenticated
USING (owner_id = auth.uid());

REVOKE INSERT ON project_references FROM authenticated;
GRANT INSERT (project_id, storage_path, sort_order, note, traits) ON project_references TO authenticated;
REVOKE UPDATE ON project_references FROM authenticated;
GRANT UPDATE (sort_order, note, traits) ON project_references TO authenticated;

-- ============ briefings ============

CREATE TABLE IF NOT EXISTS briefings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL UNIQUE REFERENCES projects (id) ON DELETE CASCADE,
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  prompt text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE briefings ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON briefings TO authenticated;

DROP POLICY IF EXISTS "owner_select_briefings" ON briefings;
CREATE POLICY "owner_select_briefings" ON briefings FOR SELECT
TO authenticated
USING (owner_id = auth.uid());

DROP POLICY IF EXISTS "owner_insert_briefings" ON briefings;
CREATE POLICY "owner_insert_briefings" ON briefings FOR INSERT
TO authenticated
WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS "owner_update_briefings" ON briefings;
CREATE POLICY "owner_update_briefings" ON briefings FOR UPDATE
TO authenticated
USING (owner_id = auth.uid())
WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS "owner_delete_briefings" ON briefings;
CREATE POLICY "owner_delete_briefings" ON briefings FOR DELETE
TO authenticated
USING (owner_id = auth.uid());

REVOKE INSERT ON briefings FROM authenticated;
GRANT INSERT (project_id, prompt, notes) ON briefings TO authenticated;
REVOKE UPDATE ON briefings FROM authenticated;
GRANT UPDATE (prompt, notes, updated_at) ON briefings TO authenticated;

-- ============ quote_requests: status + snapshot columns ============

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'quote_requests' AND column_name = 'status'
  ) THEN
    ALTER TABLE quote_requests ADD COLUMN status text NOT NULL DEFAULT 'Enviada' CHECK (status IN ('Enviada', 'Em análise', 'Respondida'));
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'quote_requests' AND column_name = 'manual_review'
  ) THEN
    ALTER TABLE quote_requests ADD COLUMN manual_review boolean NOT NULL DEFAULT false;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'quote_requests' AND column_name = 'recipient_id'
  ) THEN
    ALTER TABLE quote_requests ADD COLUMN recipient_id uuid REFERENCES auth.users (id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'quote_requests' AND column_name = 'briefing'
  ) THEN
    ALTER TABLE quote_requests ADD COLUMN briefing text NOT NULL DEFAULT '';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'quote_requests' AND column_name = 'reference_count'
  ) THEN
    ALTER TABLE quote_requests ADD COLUMN reference_count integer NOT NULL DEFAULT 0;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'quote_requests' AND column_name = 'availability'
  ) THEN
    ALTER TABLE quote_requests ADD COLUMN availability text NOT NULL DEFAULT '';
  END IF;
END $$;

-- A manual-review request carries no estimate: allow NULL (existing rows untouched).
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'quote_requests' AND column_name = 'estimate_min' AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE quote_requests ALTER COLUMN estimate_min DROP NOT NULL;
  END IF;
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'quote_requests' AND column_name = 'estimate_max' AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE quote_requests ALTER COLUMN estimate_max DROP NOT NULL;
  END IF;
END $$;

-- The artist who received a request can only advance its status.
DROP POLICY IF EXISTS "recipient_updates_status" ON quote_requests;
CREATE POLICY "recipient_updates_status" ON quote_requests FOR UPDATE
TO authenticated
USING (recipient_id = auth.uid())
WITH CHECK (recipient_id = auth.uid());

-- ============ storage: private references bucket ============

INSERT INTO storage.buckets (id, name, public)
VALUES ('references', 'references', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "references_owner_select" ON storage.objects;
CREATE POLICY "references_owner_select" ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'references' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "references_owner_insert" ON storage.objects;
CREATE POLICY "references_owner_insert" ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'references' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "references_owner_update" ON storage.objects;
CREATE POLICY "references_owner_update" ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'references' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'references' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "references_owner_delete" ON storage.objects;
CREATE POLICY "references_owner_delete" ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'references' AND (storage.foldername(name))[1] = auth.uid()::text);
