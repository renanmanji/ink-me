/*
# Create user profiles with admin/client roles and client linking

1. Purpose
Admins (tattoo studios/artists) manage their own pages and register clients.
Clients sign in and access their admin's page to see projects and request
quotes. This migration adds the profile layer on top of Supabase auth.

2. New Tables
- `profiles` — one per signed-up user (created automatically by trigger).
  - `id` (uuid, primary key, references auth.users, cascade on delete)
  - `role` (text: 'admin' or 'cliente', default 'cliente')
  - `display_name` (text)
  - `studio_slug` (text, unique, nullable) — public page code for admins only
  - `created_at` (timestamp)

- `admin_clients` — link between an admin and a client they registered.
  - `admin_id` (uuid, references auth.users, cascade)
  - `client_id` (uuid, references auth.users, cascade)
  - `created_at` (timestamp)
  - primary key (admin_id, client_id)

3. Modified Tables
- `quote_requests`: ADD `admin_id` (uuid, nullable, references auth.users,
  ON DELETE SET NULL) — the admin whose page the client used to request it.

4. Automation
- `handle_new_user()` (SECURITY DEFINER, fixed search_path) runs on every new
  auth.users insert and creates the matching profile row automatically.

5. Security (RLS enabled on both new tables)
- profiles: users read/update their own row; anyone (incl. anon) can read a
  row by its public `studio_slug` (studio pages are public landing info);
  clients can read the profile of an admin they are linked to.
- admin_clients: admins read/insert/delete their own links; clients can
  insert a link with themselves as client (joining via code) and read links
  that point to them.
- quote_requests: previous owner rules kept; admins can additionally read
  quotes tagged with their own admin_id.
- Grants: anon + authenticated keep working (the app uses the anon key).

6. Important Notes
- Email confirmation stays OFF, so signUp returns a session immediately and
  the client can create the link in the same flow.
- Migration is idempotent (IF NOT EXISTS, DROP POLICY IF EXISTS, OR REPLACE
  for the function).
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'cliente' CHECK (role IN ('admin', 'cliente')),
  display_name text NOT NULL DEFAULT '',
  studio_slug text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admin_clients (
  admin_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  client_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (admin_id, client_id)
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'quote_requests' AND column_name = 'admin_id'
  ) THEN
    ALTER TABLE quote_requests
      ADD COLUMN admin_id uuid REFERENCES auth.users (id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_admin_clients_admin ON admin_clients (admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_clients_client ON admin_clients (client_id);

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, role, display_name)
  VALUES (NEW.id, 'cliente', COALESCE(NEW.raw_user_meta_data ->> 'display_name', split_part(NEW.email, '@', 1)))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION handle_new_user();

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_clients ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON profiles TO anon, authenticated;
GRANT SELECT, INSERT, DELETE ON admin_clients TO anon, authenticated;
GRANT SELECT, INSERT ON quote_requests TO anon, authenticated;

DROP POLICY IF EXISTS "read_own_profile" ON profiles;
CREATE POLICY "read_own_profile" ON profiles FOR SELECT
TO anon, authenticated
USING (
  id = auth.uid()
  OR studio_slug IS NOT NULL
  OR EXISTS (
    SELECT 1 FROM admin_clients ac
    WHERE ac.admin_id = profiles.id AND ac.client_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile" ON profiles FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "admin_reads_own_links" ON admin_clients;
CREATE POLICY "admin_reads_own_links" ON admin_clients FOR SELECT
TO anon, authenticated
USING (admin_id = auth.uid() OR client_id = auth.uid());

DROP POLICY IF EXISTS "admin_manages_own_links" ON admin_clients;
CREATE POLICY "admin_manages_own_links" ON admin_clients FOR INSERT
TO anon, authenticated
WITH CHECK (admin_id = auth.uid() OR client_id = auth.uid());

DROP POLICY IF EXISTS "admin_deletes_own_links" ON admin_clients;
CREATE POLICY "admin_deletes_own_links" ON admin_clients FOR DELETE
TO authenticated
USING (admin_id = auth.uid());

-- Clientes enxergam orçamentos que enviaram; admins leem os seus (como dono
-- ou via admin_id) e orçamentos compartilhados (user_id nulo).
DROP POLICY IF EXISTS "select_shared_or_own_quote_requests" ON quote_requests;
CREATE POLICY "select_shared_or_own_quote_requests" ON quote_requests FOR SELECT
TO anon, authenticated
USING (
  user_id IS NULL
  OR user_id = auth.uid()
  OR admin_id = auth.uid()
);

DROP POLICY IF EXISTS "insert_own_quote_requests" ON quote_requests;
CREATE POLICY "insert_own_quote_requests" ON quote_requests FOR INSERT
TO anon, authenticated
WITH CHECK (user_id IS NULL OR user_id = auth.uid());

-- Projetos: além do dono e das linhas compartilhadas, clientes vinculados
-- podem ver os projetos do admin ao qual estão ligados.
DROP POLICY IF EXISTS "select_shared_or_own_projects" ON projects;
CREATE POLICY "select_shared_or_own_projects" ON projects FOR SELECT
TO anon, authenticated
USING (
  user_id IS NULL
  OR user_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM admin_clients ac
    WHERE ac.admin_id = projects.user_id AND ac.client_id = auth.uid()
  )
);

REVOKE EXECUTE ON FUNCTION handle_new_user() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION handle_new_user() TO authenticated;
