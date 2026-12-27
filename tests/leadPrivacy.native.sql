\set ON_ERROR_STOP on
-- TEST FIXTURES ONLY. Run in a newly initialized disposable database, never Supabase.
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN BYPASSRLS;
CREATE SCHEMA auth;
CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql STABLE AS $$
 SELECT coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb
$$;
GRANT USAGE ON SCHEMA auth, public TO anon, authenticated, service_role;
CREATE TABLE public.leads (id uuid PRIMARY KEY, payload text NOT NULL);
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
GRANT INSERT, UPDATE, DELETE ON public.leads TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.leads TO authenticated, service_role;
CREATE POLICY "Anyone can submit Wave Check leads" ON public.leads FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Anyone can submit leads" ON public.leads FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Authenticated users can view leads" ON public.leads FOR SELECT TO authenticated USING (true);
INSERT INTO public.leads VALUES ('00000000-0000-4000-8000-000000000001','synthetic A'), ('00000000-0000-4000-8000-000000000002','synthetic B');
CREATE TEMP TABLE insert_policy_snapshot AS
 SELECT policyname,roles,cmd,qual,with_check,permissive FROM pg_policies WHERE schemaname='public' AND tablename='leads' AND cmd='INSERT';
SET ROLE authenticated;
SET request.jwt.claims='{"app_metadata":{"role":"member"}}';
DO $$ BEGIN IF (SELECT count(*) FROM public.leads)<>2 THEN RAISE EXCEPTION 'baseline not reproduced'; END IF; RAISE NOTICE 'PASS 01: permissive baseline reproduced with synthetic fixture'; END $$;
RESET ROLE;
BEGIN;
\ir ../proposed-migrations/lead_reads_owner_only.sql
COMMIT;
DO $$ BEGIN
 IF EXISTS ((SELECT * FROM insert_policy_snapshot EXCEPT SELECT policyname,roles,cmd,qual,with_check,permissive FROM pg_policies WHERE schemaname='public' AND tablename='leads' AND cmd='INSERT') UNION ALL (SELECT policyname,roles,cmd,qual,with_check,permissive FROM pg_policies WHERE schemaname='public' AND tablename='leads' AND cmd='INSERT' EXCEPT SELECT * FROM insert_policy_snapshot)) THEN RAISE EXCEPTION 'insert policy changed'; END IF;
 IF (SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename='leads' AND cmd IN ('SELECT','ALL'))<>1 THEN RAISE EXCEPTION 'unexpected read policy'; END IF;
 RAISE NOTICE 'PASS 02: only owner SELECT policy; both original INSERT policies unchanged';
END $$;
SET ROLE authenticated;
SET request.jwt.claims='{"app_metadata":{"role":"member"}}';
DO $$ BEGIN IF (SELECT count(*) FROM public.leads)<>0 THEN RAISE EXCEPTION 'ordinary member can read'; END IF; RAISE NOTICE 'PASS 03: ordinary member denied lead reads'; END $$;
SET request.jwt.claims='{"user_metadata":{"role":"owner"},"app_metadata":{"role":"member"}}';
DO $$ BEGIN IF (SELECT count(*) FROM public.leads)<>0 THEN RAISE EXCEPTION 'user metadata spoof grants access'; END IF; RAISE NOTICE 'PASS 04: user-editable metadata spoof denied'; END $$;
SET request.jwt.claims='{}';
DO $$ BEGIN IF (SELECT count(*) FROM public.leads)<>0 THEN RAISE EXCEPTION 'missing claim grants access'; END IF; RAISE NOTICE 'PASS 05: missing role denied'; END $$;
SET request.jwt.claims='{"app_metadata":{"role":"Owner"}}';
DO $$ BEGIN IF (SELECT count(*) FROM public.leads)<>0 THEN RAISE EXCEPTION 'incorrect role grants access'; END IF; RAISE NOTICE 'PASS 06: nonmatching role denied'; END $$;
SET request.jwt.claims='{"app_metadata":{"role":"owner"}}';
DO $$ BEGIN IF (SELECT count(*) FROM public.leads)<>2 THEN RAISE EXCEPTION 'trusted owner denied'; END IF; RAISE NOTICE 'PASS 07: trusted owner reads synthetic fixtures'; END $$;
DO $$ DECLARE affected int; BEGIN
 UPDATE public.leads SET payload='unexpected';
 GET DIAGNOSTICS affected=ROW_COUNT; IF affected<>0 THEN RAISE EXCEPTION 'owner could update without policy'; END IF;
 DELETE FROM public.leads; GET DIAGNOSTICS affected=ROW_COUNT; IF affected<>0 THEN RAISE EXCEPTION 'owner could delete without policy'; END IF;
 RAISE NOTICE 'PASS 08: SELECT change did not grant update/delete';
END $$;
DO $$ BEGIN
 BEGIN INSERT INTO public.leads VALUES ('00000000-0000-4000-8000-000000000004','unexpected'); RAISE EXCEPTION 'authenticated insert bypass'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 RAISE NOTICE 'PASS 09: authenticated INSERT behavior unchanged (no policy in current catalog)';
END $$;
RESET ROLE;
SET ROLE anon;
SET request.jwt.claims='{}';
INSERT INTO public.leads VALUES ('00000000-0000-4000-8000-000000000003','synthetic public submission');
DO $$ BEGIN
 BEGIN PERFORM count(*) FROM public.leads; RAISE EXCEPTION 'anon read bypass'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 RAISE NOTICE 'PASS 10: anonymous submission succeeded; anonymous SELECT denied';
END $$;
RESET ROLE;
SET ROLE service_role;
DO $$ BEGIN IF (SELECT count(*) FROM public.leads)<>3 THEN RAISE EXCEPTION 'service role changed or anonymous insert lost'; END IF; RAISE NOTICE 'PASS 11: service read and anonymous lead persistence preserved'; END $$;
RESET ROLE;
SET ROLE authenticated;
SET request.jwt.claims='{"app_metadata":{"role":"owner"}}';
DO $$ BEGIN IF (SELECT count(*) FROM public.leads)<>3 THEN RAISE EXCEPTION 'owner cannot see new submission'; END IF; RAISE NOTICE 'PASS 12: owner sees new submitted lead'; END $$;
RESET ROLE;
SELECT '12/12 isolated native PostgreSQL gates passed' AS result;
