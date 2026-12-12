-- v25: garante o vínculo cliente -> tatuador pelo código do estúdio.
-- Idempotente, sem apagar dados. O app passou a usar INSERT simples em
-- admin_clients (o upsert exigia UPDATE, que não é concedido aqui).
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_clients ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON profiles TO authenticated;
GRANT SELECT, INSERT, DELETE ON admin_clients TO authenticated;

DROP POLICY IF EXISTS "read_own_profile" ON profiles;
CREATE POLICY "read_own_profile" ON profiles FOR SELECT TO authenticated
USING (
  auth.uid() = id
  OR (role = 'admin' AND studio_slug IS NOT NULL)
  OR EXISTS (
    SELECT 1 FROM admin_clients ac
    WHERE (ac.admin_id = profiles.id AND ac.client_id = auth.uid())
       OR (ac.client_id = profiles.id AND ac.admin_id = auth.uid())
  )
);

DROP POLICY IF EXISTS "v25_read_own_links" ON admin_clients;
CREATE POLICY "v25_read_own_links" ON admin_clients FOR SELECT TO authenticated
USING (admin_id = auth.uid() OR client_id = auth.uid());

DROP POLICY IF EXISTS "v25_insert_own_link" ON admin_clients;
CREATE POLICY "v25_insert_own_link" ON admin_clients FOR INSERT TO authenticated
WITH CHECK (client_id = auth.uid() OR admin_id = auth.uid());
