/*
# Grant UPDATE on quote_requests to authenticated

1. Purpose
The previous migration added the "recipient_updates_status" policy so the
artist receiving a quote request can advance its status
('Enviada' -> 'Em análise' -> 'Respondida'), but no table-level UPDATE grant
existed, so every status update would fail with 42501 permission denied.

2. Changes
- GRANT UPDATE on quote_requests TO authenticated (anon keeps INSERT/SELECT
  only). RLS still restricts updates to the recipient artist only.

3. Notes
- Idempotent: grants can be re-run safely.
*/

GRANT UPDATE ON quote_requests TO authenticated;
