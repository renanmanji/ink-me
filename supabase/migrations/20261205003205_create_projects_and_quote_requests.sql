/*
# Create tattoo projects and quote requests tables

1. Purpose
This app ("Ink Me") is a tattoo design assistant with no sign-in screen. Anyone
using the app works as a single shared workspace: projects created in the
"Criar" flow and quote requests ("fichas técnicas") generated in the "Orçar"
screen must be stored in the database so they survive reloads.

2. New Tables
- `projects`: one row per tattoo idea the user is working on.
  - `id` (uuid, primary key, auto-generated)
  - `title` (text, not null) — display title, e.g. "Fine line no antebraço esquerdo"
  - `idea` (text, not null, default '') — the creative concept description
  - `meaning` (text, not null, default '') — personal meaning behind the tattoo
  - `elements` (jsonb, not null, default '[]') — list of required visual elements
  - `avoid` (text, not null, default '') — things the artist should avoid
  - `style` (text, not null) — one of the app's tattoo styles (Fine line, Old School, ...)
  - `color` (text, not null) — ink color choice (Colorido, Preto e cinza, Black)
  - `place` (text, not null) — body region label chosen on the body map
  - `size` (numeric, not null) — size in centimeters
  - `step` (integer, not null, default 0) — current step of the creation flow (0-4)
  - `image` (text, not null, default '/flash-serpente.png') — thumbnail image path
  - `created_at` / `updated_at` (timestamps) — creation and last edit times

- `quote_requests`: one row per "ficha técnica" the user generates to send to
  a tattoo artist via WhatsApp.
  - `id` (uuid, primary key, auto-generated)
  - `project_id` (uuid, nullable, foreign key to projects, cascades on delete)
  - `name` (text, not null) — person requesting the quote
  - `city` (text, not null) — city / neighborhood
  - `notes` (text, not null, default '') — optional observations
  - `style`, `color`, `place` (text, not null) — snapshot of the draft choices
  - `size` (numeric, not null) — size in centimeters
  - `estimate_min`, `estimate_max` (numeric, not null) — estimated price range in BRL
  - `hours` (numeric, not null) — estimated session hours
  - `created_at` (timestamp)

3. Security
- Row Level Security is ENABLED on both tables.
- The app has no authentication: the anon-key client reads and writes as `anon`
  for its entire lifetime. Policies are scoped `TO anon, authenticated` and
  intentionally allow full CRUD (`USING (true)` / `WITH CHECK (true)`) because
  this data is a shared workspace, not per-user private data.
- Grants: SELECT/INSERT/UPDATE/DELETE given to `anon` and `authenticated` only
  (the roles the app actually uses). No `service_role` grant needed — there are
  no edge functions touching these tables yet.

4. Important Notes
- `elements` uses jsonb to store the array of element strings as-is.
- `quote_requests.project_id` is nullable and ON DELETE CASCADE: deleting a
  project removes its quote history, but a quote can also exist standalone.
- Migration is idempotent (IF NOT EXISTS / DROP POLICY IF EXISTS).
*/

CREATE TABLE IF NOT EXISTS projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  idea text NOT NULL DEFAULT '',
  meaning text NOT NULL DEFAULT '',
  elements jsonb NOT NULL DEFAULT '[]'::jsonb,
  avoid text NOT NULL DEFAULT '',
  style text NOT NULL,
  color text NOT NULL,
  place text NOT NULL,
  size numeric NOT NULL,
  step integer NOT NULL DEFAULT 0,
  image text NOT NULL DEFAULT '/flash-serpente.png',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS quote_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES projects (id) ON DELETE CASCADE,
  name text NOT NULL,
  city text NOT NULL,
  notes text NOT NULL DEFAULT '',
  style text NOT NULL,
  color text NOT NULL,
  place text NOT NULL,
  size numeric NOT NULL,
  estimate_min numeric NOT NULL,
  estimate_max numeric NOT NULL,
  hours numeric NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_projects_updated_at ON projects (updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_quote_requests_project ON quote_requests (project_id);

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE quote_requests ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON projects TO anon, authenticated;
GRANT SELECT, INSERT ON quote_requests TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_projects" ON projects;
CREATE POLICY "anon_select_projects" ON projects FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_projects" ON projects;
CREATE POLICY "anon_insert_projects" ON projects FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_projects" ON projects;
CREATE POLICY "anon_update_projects" ON projects FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_projects" ON projects;
CREATE POLICY "anon_delete_projects" ON projects FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_select_quote_requests" ON quote_requests;
CREATE POLICY "anon_select_quote_requests" ON quote_requests FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_quote_requests" ON quote_requests;
CREATE POLICY "anon_insert_quote_requests" ON quote_requests FOR INSERT
TO anon, authenticated WITH CHECK (true);
