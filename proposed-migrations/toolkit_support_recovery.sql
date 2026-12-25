-- REVIEW ONLY. Apply solely in a new isolated PostgreSQL cluster with synthetic data.
-- Production role mapping/authentication and migration approval remain separate gates.
BEGIN;
CREATE ROLE toolkit_support_owner NOLOGIN NOINHERIT NOBYPASSRLS;
CREATE ROLE toolkit_support_executor NOLOGIN NOINHERIT NOBYPASSRLS;
-- No login or member is granted to either role.
CREATE SCHEMA toolkit_support_private;
REVOKE ALL ON SCHEMA toolkit_support_private FROM PUBLIC, anon, authenticated, service_role, toolkit_support_owner;
GRANT USAGE ON SCHEMA toolkit_support_private TO toolkit_support_executor;
GRANT USAGE ON SCHEMA public TO toolkit_support_owner, toolkit_support_executor;
-- Only needed temporarily to transfer ownership of the fixed functions.
GRANT CREATE ON SCHEMA public TO toolkit_support_executor;

CREATE TABLE toolkit_support_private.cases (
  case_id text PRIMARY KEY CHECK (case_id ~ '^[0-9a-f]{32}$'),
  buyer_subject uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','denied','revoked')),
  resolved_stripe_session text,
  created_at_ms bigint NOT NULL CHECK (created_at_ms > 0),
  approved_at_ms bigint,
  expires_at_ms bigint,
  closed_at_ms bigint,
  CHECK (resolved_stripe_session IS NULL OR resolved_stripe_session ~ '^cs_live_[A-Za-z0-9_]{1,250}$'),
  CHECK (
    (status='pending' AND resolved_stripe_session IS NULL AND approved_at_ms IS NULL AND expires_at_ms IS NULL AND closed_at_ms IS NULL)
    OR (status='denied' AND resolved_stripe_session IS NULL AND approved_at_ms IS NULL AND expires_at_ms IS NULL AND closed_at_ms IS NOT NULL AND closed_at_ms>=created_at_ms)
    OR (status IN ('approved','revoked') AND resolved_stripe_session IS NOT NULL AND approved_at_ms IS NOT NULL
      AND expires_at_ms IS NOT NULL AND approved_at_ms>=created_at_ms AND expires_at_ms>approved_at_ms
      AND expires_at_ms-approved_at_ms<=86400000
      AND ((status='approved' AND closed_at_ms IS NULL) OR (status='revoked' AND closed_at_ms IS NOT NULL AND closed_at_ms>=approved_at_ms)))
  )
);
CREATE UNIQUE INDEX toolkit_support_one_pending ON toolkit_support_private.cases(buyer_subject) WHERE status='pending';
ALTER TABLE toolkit_support_private.cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE toolkit_support_private.cases FORCE ROW LEVEL SECURITY;
REVOKE ALL ON toolkit_support_private.cases FROM PUBLIC, anon, authenticated, service_role, toolkit_support_owner, toolkit_support_executor;
GRANT SELECT, INSERT, UPDATE ON toolkit_support_private.cases TO toolkit_support_executor;
CREATE POLICY support_executor_cases ON toolkit_support_private.cases FOR ALL TO toolkit_support_executor USING (true) WITH CHECK (true);
-- The existing entitlement table remains forced-RLS, and no browser policies are introduced.
GRANT SELECT, INSERT ON public.toolkit_entitlements TO toolkit_support_executor;
CREATE POLICY support_executor_read ON public.toolkit_entitlements FOR SELECT TO toolkit_support_executor USING (true);
CREATE POLICY support_executor_insert ON public.toolkit_entitlements FOR INSERT TO toolkit_support_executor WITH CHECK (true);

-- Only the trusted server may request a case for its independently verified buyer UUID.
-- The client must not choose this UUID, session ID or the role used to call RPC.
CREATE FUNCTION public.toolkit_support_request(p_buyer_subject uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE v_id text; v_now bigint;
BEGIN
  IF p_buyer_subject IS NULL THEN RETURN NULL; END IF;
  v_now:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
  INSERT INTO toolkit_support_private.cases(case_id,buyer_subject,created_at_ms)
  VALUES (replace(gen_random_uuid()::text,'-',''),p_buyer_subject,v_now)
  ON CONFLICT (buyer_subject) WHERE status='pending' DO NOTHING RETURNING case_id INTO v_id;
  IF v_id IS NULL THEN
    SELECT case_id INTO v_id FROM toolkit_support_private.cases WHERE buyer_subject=p_buyer_subject AND status='pending';
  END IF;
  RETURN v_id;
END $$;

-- OWNER role only. The owner must verify receipt in the correct Stripe account
-- through a trusted operator workflow before supplying the internally resolved ID.
-- Approval is NOT payment proof or entitlement; no grant occurs here.
CREATE FUNCTION public.toolkit_support_approve(p_case_id text,p_buyer_subject uuid,p_session text,p_ttl_minutes integer)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE v_now bigint;
BEGIN
  IF p_case_id IS NULL OR p_case_id !~ '^[0-9a-f]{32}$' OR p_buyer_subject IS NULL
    OR p_session IS NULL OR p_session !~ '^cs_live_[A-Za-z0-9_]{1,250}$'
    OR p_ttl_minutes IS NULL OR p_ttl_minutes<1 OR p_ttl_minutes>1440 THEN RETURN false; END IF;
  -- Lock first, then take the database clock, so a blocked decision cannot use a stale time.
  PERFORM 1 FROM toolkit_support_private.cases WHERE case_id=p_case_id AND buyer_subject=p_buyer_subject AND status='pending' FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  v_now:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
  UPDATE toolkit_support_private.cases SET status='approved',resolved_stripe_session=p_session,
    approved_at_ms=v_now,expires_at_ms=v_now+p_ttl_minutes::bigint*60000
    WHERE case_id=p_case_id AND buyer_subject=p_buyer_subject AND status='pending';
  RETURN FOUND;
END $$;

-- OWNER role only. A denial or revocation is permanent for this case.
-- Revoking this support case prevents future claims; it does not erase an already
-- issued valid entitlement, which has a separate revocation/payment policy.
CREATE FUNCTION public.toolkit_support_close(p_case_id text,p_buyer_subject uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE v_status text; v_now bigint;
BEGIN
  IF p_case_id IS NULL OR p_case_id !~ '^[0-9a-f]{32}$' OR p_buyer_subject IS NULL THEN RETURN false; END IF;
  SELECT status INTO v_status FROM toolkit_support_private.cases
    WHERE case_id=p_case_id AND buyer_subject=p_buyer_subject FOR UPDATE;
  IF NOT FOUND OR v_status NOT IN ('pending','approved') THEN RETURN false; END IF;
  v_now:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
  UPDATE toolkit_support_private.cases SET status=CASE WHEN v_status='pending' THEN 'denied' ELSE 'revoked' END,
    closed_at_ms=v_now WHERE case_id=p_case_id AND buyer_subject=p_buyer_subject AND status=v_status;
  RETURN FOUND;
END $$;

-- Only the trusted server calls this after authenticating the buyer. Never expose
-- the JSON record or its payment reference directly to the browser.
CREATE FUNCTION public.toolkit_support_find(p_case_id text,p_buyer_subject uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE v_result jsonb;
BEGIN
  IF p_case_id IS NULL OR p_case_id !~ '^[0-9a-f]{32}$' OR p_buyer_subject IS NULL THEN RETURN NULL; END IF;
  SELECT jsonb_build_object('caseId',case_id,'buyerSubject',buyer_subject::text,
    'resolvedStripeSession',resolved_stripe_session,'status',status,
    'approvedAt',approved_at_ms,'expiresAt',expires_at_ms) INTO v_result
  FROM toolkit_support_private.cases WHERE case_id=p_case_id AND buyer_subject=p_buyer_subject
    AND status='approved' AND expires_at_ms>floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
  RETURN v_result;
END $$;

-- Trusted server independently verifies confirmed auth + exact Stripe offer,
-- payment owner, capture/refund/dispute before calling. No browser-supplied evidence.
-- One transaction: case lock, compare complete approval, database clock, immutable grant.
CREATE FUNCTION public.toolkit_support_claim(p_case_id text,p_buyer_subject uuid,p_session text,p_intent text,
  p_approved_at_ms bigint,p_expires_at_ms bigint)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE v_case toolkit_support_private.cases%ROWTYPE; v_now bigint;
BEGIN
  IF p_case_id IS NULL OR p_case_id !~ '^[0-9a-f]{32}$' OR p_buyer_subject IS NULL
    OR p_session IS NULL OR p_session !~ '^cs_live_[A-Za-z0-9_]{1,250}$'
    OR p_intent IS NULL OR p_intent !~ '^pi_[A-Za-z0-9_]{1,250}$'
    OR p_approved_at_ms IS NULL OR p_expires_at_ms IS NULL THEN RETURN false; END IF;
  SELECT * INTO v_case FROM toolkit_support_private.cases
    WHERE case_id=p_case_id AND buyer_subject=p_buyer_subject FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  v_now:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
  IF v_case.status<>'approved' OR v_case.resolved_stripe_session IS DISTINCT FROM p_session
    OR v_case.approved_at_ms IS DISTINCT FROM p_approved_at_ms
    OR v_case.expires_at_ms IS DISTINCT FROM p_expires_at_ms
    OR v_case.expires_at_ms<=v_now OR v_case.approved_at_ms>v_now THEN RETURN false; END IF;
  -- Uniqueness arbitration can wait on a concurrent entitlement writer.
  -- An inner subtransaction lets a clock recheck roll back ONLY our insert
  -- if approval expired while waiting, without altering any existing grant.
  BEGIN
    INSERT INTO public.toolkit_entitlements(stripe_session_id,stripe_payment_intent_id,buyer_subject)
      VALUES (p_session,p_intent,p_buyer_subject) ON CONFLICT DO NOTHING;
    v_now:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
    IF v_case.expires_at_ms<=v_now OR v_case.approved_at_ms>v_now THEN
      RAISE SQLSTATE 'PZ001' USING MESSAGE='Toolkit approval no longer valid';
    END IF;
    RETURN EXISTS (SELECT 1 FROM public.toolkit_entitlements
      WHERE stripe_session_id=p_session AND stripe_payment_intent_id=p_intent
        AND buyer_subject=p_buyer_subject AND revoked_at IS NULL);
  EXCEPTION WHEN SQLSTATE 'PZ001' THEN
    RETURN false;
  END;
END $$;

ALTER FUNCTION public.toolkit_support_request(uuid) OWNER TO toolkit_support_executor;
ALTER FUNCTION public.toolkit_support_approve(text,uuid,text,integer) OWNER TO toolkit_support_executor;
ALTER FUNCTION public.toolkit_support_close(text,uuid) OWNER TO toolkit_support_executor;
ALTER FUNCTION public.toolkit_support_find(text,uuid) OWNER TO toolkit_support_executor;
ALTER FUNCTION public.toolkit_support_claim(text,uuid,text,text,bigint,bigint) OWNER TO toolkit_support_executor;
REVOKE CREATE ON SCHEMA public FROM toolkit_support_executor;

-- PostgreSQL functions default to EXECUTE for PUBLIC: explicitly revoke all
-- relevant browser and server roles, including default grants, before enabling.
REVOKE ALL ON FUNCTION public.toolkit_support_request(uuid),
  public.toolkit_support_approve(text,uuid,text,integer),public.toolkit_support_close(text,uuid),
  public.toolkit_support_find(text,uuid),public.toolkit_support_claim(text,uuid,text,text,bigint,bigint)
  FROM PUBLIC, anon, authenticated, service_role, toolkit_support_owner;
GRANT EXECUTE ON FUNCTION public.toolkit_support_approve(text,uuid,text,integer),
  public.toolkit_support_close(text,uuid) TO toolkit_support_owner;
GRANT EXECUTE ON FUNCTION public.toolkit_support_request(uuid),public.toolkit_support_find(text,uuid),
  public.toolkit_support_claim(text,uuid,text,text,bigint,bigint) TO service_role;
COMMIT;
