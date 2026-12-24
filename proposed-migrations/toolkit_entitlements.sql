-- PROPOSED ONLY; NOT APPLIED. Review effective roles, RLS and privileges first.
-- No client policies or browser access. Only a separately approved server role
-- with verified provider identity/payment may claim an entitlement.
BEGIN;
CREATE TABLE public.toolkit_entitlements (
  stripe_session_id text PRIMARY KEY CHECK (stripe_session_id ~ '^cs_live_[A-Za-z0-9_]{1,250}$'),
  stripe_payment_intent_id text UNIQUE NOT NULL CHECK (stripe_payment_intent_id ~ '^pi_[A-Za-z0-9_]{1,250}$'),
  buyer_subject uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz
);
CREATE INDEX toolkit_entitlements_buyer_idx ON public.toolkit_entitlements (buyer_subject);
ALTER TABLE public.toolkit_entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.toolkit_entitlements FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.toolkit_entitlements FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, INSERT ON public.toolkit_entitlements TO service_role;
-- No update/delete grant here; refund/dispute verified live at download.
-- Claim adapter: transaction INSERT ... ON CONFLICT DO NOTHING; following
-- SELECT must match BOTH unique references, current subject, revoked_at IS NULL.
-- Never use DO UPDATE or reactivate/reassign a conflicting row.
COMMIT;
