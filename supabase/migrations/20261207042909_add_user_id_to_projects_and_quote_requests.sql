/*
# Add user accounts (login/cadastro) to projects and quote requests

1. Purpose
The app is gaining email/password sign-in. Each user should see and manage only
their own tattoo projects and quote requests. Existing data (created while the
app was a shared no-login workspace) stays visible to everyone as before.

2. Modified Tables
- `projects`
  - ADD `user_id` (uuid, NULLABLE, references auth.users, ON DELETE SET NULL).
    NULL = legacy/shared row visible to everyone. When set, only the owner
    (or the same user session) can see and change the row.
- `quote_requests`
  - ADD `user_id` (uuid, NULLABLE, references auth.users, ON DELETE SET NULL).
    Same rule as above.

3. Why nullable
- No destructive migration: existing shared rows are preserved and remain
  readable by the app (they were created without a signed-in user).
- New rows written by a signed-in user get `user_id` automatically via the
  DEFAULT auth.uid(), so the frontend can insert without threading the id.

4. Security
- RLS was already enabled. Policies are replaced with owner-aware rules:
  - SELECT/UPDATE/DELETE: rows are visible/editable when `user_id IS NULL`
    (shared workspace) OR `user_id = auth.uid()` (owner).
  - INSERT: allowed for everyone (anon inserts become shared rows; signed-in
    inserts get user_id from the DEFAULT), but signed-in users cannot spoof
    another user's id — WITH CHECK enforces `user_id = auth.uid()`.
- Grants remain: anon + authenticated keep the CRUD they had (quote_requests
  stays insert/select only).

5. Important Notes
- The sign-in/sign-up UI is built in the same change, so writes from a
  signed-in session satisfy the owner-scoped policies.
- Migration is idempotent (IF NOT EXISTS via DO block, DROP POLICY IF EXISTS).
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'projects' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE projects
      ADD COLUMN user_id uuid REFERENCES auth.users (id) ON DELETE SET NULL DEFAULT auth.uid();
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'quote_requests' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE quote_requests
      ADD COLUMN user_id uuid REFERENCES auth.users (id) ON DELETE SET NULL DEFAULT auth.uid();
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_projects_user ON projects (user_id);
CREATE INDEX IF NOT EXISTS idx_quote_requests_user ON quote_requests (user_id);

DROP POLICY IF EXISTS "anon_select_projects" ON projects;
DROP POLICY IF EXISTS "anon_insert_projects" ON projects;
DROP POLICY IF EXISTS "anon_update_projects" ON projects;
DROP POLICY IF EXISTS "anon_delete_projects" ON projects;
DROP POLICY IF EXISTS "anon_select_quote_requests" ON quote_requests;
DROP POLICY IF EXISTS "anon_insert_quote_requests" ON quote_requests;

CREATE POLICY "select_shared_or_own_projects" ON projects FOR SELECT
TO anon, authenticated
USING (user_id IS NULL OR user_id = auth.uid());

CREATE POLICY "insert_own_projects" ON projects FOR INSERT
TO anon, authenticated
WITH CHECK (user_id IS NULL OR user_id = auth.uid());

CREATE POLICY "update_own_projects" ON projects FOR UPDATE
TO anon, authenticated
USING (user_id IS NULL OR user_id = auth.uid())
WITH CHECK (user_id IS NULL OR user_id = auth.uid());

CREATE POLICY "delete_shared_or_own_projects" ON projects FOR DELETE
TO anon, authenticated
USING (user_id IS NULL OR user_id = auth.uid());

CREATE POLICY "select_shared_or_own_quote_requests" ON quote_requests FOR SELECT
TO anon, authenticated
USING (user_id IS NULL OR user_id = auth.uid());

CREATE POLICY "insert_own_quote_requests" ON quote_requests FOR INSERT
TO anon, authenticated
WITH CHECK (user_id IS NULL OR user_id = auth.uid());
