-- REVIEW ONLY — apply after secure Pages storage and rate limiter pass isolated tests.
begin;
revoke insert on table public.wave_audit_leads from anon, authenticated;
revoke insert (submission_id,email,answers,score,top_category,opportunities,recommended_agent,confidence_label,source,report_version)
  on table public.wave_audit_leads from anon, authenticated;
drop policy if exists "Allow public Wave Audit lead inserts" on public.wave_audit_leads;
commit;
