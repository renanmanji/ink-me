/*
# Let recipient artists read their quote requests

1. Purpose
Artists could update the status of requests addressed to them
(recipient_updates_status) but could not SELECT those rows, because the read
policy only covered owner and admin_id. This migration adds recipient_id to
the read policy.

2. Changes
- quote_requests SELECT policy: also allow recipient_id = auth.uid().

3. Notes
- Idempotent (DROP POLICY IF EXISTS + CREATE).
*/

DROP POLICY IF EXISTS "select_shared_or_own_quote_requests" ON quote_requests;
CREATE POLICY "select_shared_or_own_quote_requests" ON quote_requests FOR SELECT
TO anon, authenticated
USING (
  user_id IS NULL
  OR user_id = auth.uid()
  OR admin_id = auth.uid()
  OR recipient_id = auth.uid()
);
