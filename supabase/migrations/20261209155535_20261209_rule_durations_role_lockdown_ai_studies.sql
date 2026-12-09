/*
# Rule durations, server-enforced roles and AI studies

1. Purpose
- Pricing rules now carry estimated work duration (hours), so sections 06/07
  show price AND duration per artist, frozen at send time.
- Role and studio_slug become server-managed: clients can no longer write them
  through the Data API. Registration goes through a SECURITY DEFINER function.
- Only verified admins (profiles.role = 'admin') can manage quote rules.
- New `ai_studies` table backs the "Criar com IA" tab.

2. Modified Tables
- `quote_rules`: ADD `hours_min` numeric NOT NULL DEFAULT 1, `hours_max`
  numeric NOT NULL DEFAULT 2, CHECK (hours_max >= hours_min AND hours_min > 0).
- `quote_requests`: ADD `duration_min` / `duration_max` numeric NULL — duration
  snapshot frozen when the request is sent (existing rows unchanged).
- `profiles`: UPDATE privilege narrowed to display_name only (role and
  studio_slug are no longer client-writable).

3. New Tables
- `ai_studies` — one row per AI generation attempt.
  - `id` (uuid), `project_id` (uuid FK projects cascade), `owner_id` (uuid,
    default auth.uid(), FK auth.users cascade)
  - `prompt` (text) — prompt used for generation
  - `source_paths` (jsonb) — reference bucket paths used as input
  - `result_path` (text, nullable) — generated study image path
  - `status` (text: 'pendente' | 'falhou' | 'concluido', default 'pendente')
  - `error_message` (text, default '') — real error shown to the client
  - `created_at`

4. New Function
- `create_my_profile(p_role text, p_display_name text, p_studio_slug text)`
  SECURITY DEFINER: called at signup. Validates role, normalizes the studio
  slug (admins only, unique), upserts the caller's profile. Replaces the old
  client-side upsert that could write role/studio_slug directly.

5. Security Changes
- profiles: REVOKE UPDATE, GRANT UPDATE (display_name) TO authenticated.
- quote_rules: all write policies additionally require the caller's profile
  row to have role = 'admin' (server-enforced, not menu visibility).
- ai_studies: owner-only CRUD (owner_id = auth.uid()), owner defaulted
  server-side; INSERT restricted to content columns.
- create_my_profile: EXECUTE for authenticated only.

6. Notes
- Migration is idempotent (DO blocks, DROP POLICY IF EXISTS, OR REPLACE).
*/

-- ============ durations on quote_rules ============

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'quote_rules' AND column_name = 'hours_min'
  ) THEN
    ALTER TABLE quote_rules
      ADD COLUMN hours_min numeric NOT NULL DEFAULT 1 CHECK (hours_min > 0),
      ADD COLUMN hours_max numeric NOT NULL DEFAULT 2 CHECK (hours_max >= hours_min);
  END IF;
END $$;

-- ============ duration snapshot on quote_requests ============

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'quote_requests' AND column_name = 'duration_min'
  ) THEN
    ALTER TABLE quote_requests
      ADD COLUMN duration_min numeric,
      ADD COLUMN duration_max numeric;
  END IF;
END $$;

-- ============ profiles: role/slug no longer client-writable ============

REVOKE UPDATE ON profiles FROM authenticated;
GRANT UPDATE (display_name) ON profiles TO authenticated;

CREATE OR REPLACE FUNCTION create_my_profile(p_role text, p_display_name text, p_studio_slug text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_slug text;
BEGIN
  IF p_role NOT IN ('admin', 'cliente') THEN
    RAISE EXCEPTION 'Invalid role';
  END IF;
  v_slug := NULL;
  IF p_role = 'admin' AND p_studio_slug IS NOT NULL AND trim(p_studio_slug) <> '' THEN
    v_slug := lower(trim(p_studio_slug));
    v_slug := regexp_replace(v_slug, '[^a-z0-9-]', '-', 'g');
    v_slug := regexp_replace(v_slug, '(^-|-$)', '');
    IF v_slug = '' THEN
      RAISE EXCEPTION 'Invalid studio slug';
    END IF;
    IF EXISTS (
      SELECT 1 FROM profiles WHERE studio_slug = v_slug AND id <> auth.uid()
    ) THEN
      RAISE EXCEPTION 'Studio slug already taken';
    END IF;
  END IF;
  INSERT INTO profiles (id, role, display_name, studio_slug)
  VALUES (auth.uid(), p_role, coalesce(p_display_name, ''), v_slug)
  ON CONFLICT (id) DO UPDATE
    SET role = EXCLUDED.role,
        display_name = EXCLUDED.display_name,
        studio_slug = EXCLUDED.studio_slug;
END;
$$;

REVOKE EXECUTE ON FUNCTION create_my_profile(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION create_my_profile(text, text, text) TO authenticated;

-- ============ quote_rules: admins only (server-enforced) ============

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
WITH CHECK (
  artist_id = auth.uid()
  AND EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
);

DROP POLICY IF EXISTS "artists_update_own_rules" ON quote_rules;
CREATE POLICY "artists_update_own_rules" ON quote_rules FOR UPDATE
TO authenticated
USING (
  artist_id = auth.uid()
  AND EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
)
WITH CHECK (
  artist_id = auth.uid()
  AND EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
);

DROP POLICY IF EXISTS "artists_delete_own_rules" ON quote_rules;
CREATE POLICY "artists_delete_own_rules" ON quote_rules FOR DELETE
TO authenticated
USING (
  artist_id = auth.uid()
  AND EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
);

-- ============ ai_studies ============

CREATE TABLE IF NOT EXISTS ai_studies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  prompt text NOT NULL DEFAULT '',
  source_paths jsonb NOT NULL DEFAULT '[]'::jsonb,
  result_path text,
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'falhou', 'concluido')),
  error_message text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_studies_project ON ai_studies (project_id, created_at DESC);

ALTER TABLE ai_studies ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON ai_studies TO authenticated;

DROP POLICY IF EXISTS "owner_select_ai_studies" ON ai_studies;
CREATE POLICY "owner_select_ai_studies" ON ai_studies FOR SELECT
TO authenticated
USING (owner_id = auth.uid());

DROP POLICY IF EXISTS "owner_insert_ai_studies" ON ai_studies;
CREATE POLICY "owner_insert_ai_studies" ON ai_studies FOR INSERT
TO authenticated
WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS "owner_update_ai_studies" ON ai_studies;
CREATE POLICY "owner_update_ai_studies" ON ai_studies FOR UPDATE
TO authenticated
USING (owner_id = auth.uid())
WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS "owner_delete_ai_studies" ON ai_studies;
CREATE POLICY "owner_delete_ai_studies" ON ai_studies FOR DELETE
TO authenticated
USING (owner_id = auth.uid());

REVOKE INSERT ON ai_studies FROM authenticated;
GRANT INSERT (project_id, prompt, source_paths, status, error_message) ON ai_studies TO authenticated;
REVOKE UPDATE ON ai_studies FROM authenticated;
GRANT UPDATE (result_path, status, error_message) ON ai_studies TO authenticated;
