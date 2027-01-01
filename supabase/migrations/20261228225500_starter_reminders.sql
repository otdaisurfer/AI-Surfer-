create schema if not exists private;
create table private.starter_reminders (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  consent_text text not null,
  opted_in_at timestamptz not null default now(),
  claimed_at timestamptz,
  sent_at timestamptz,
  revoked_at timestamptz
);
alter table private.starter_reminders enable row level security;
revoke all on private.starter_reminders from public, anon, authenticated;
create index on private.starter_reminders(email, opted_in_at);

create function public.request_starter_reminder(p_email text, p_consent boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  recipient text := lower(trim(p_email));
  ref uuid;
begin
  if p_consent is not true or recipient is null or length(recipient)>254
    or recipient !~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,63}$' then
    raise exception 'Invalid reminder request';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(recipient,0));
  if exists(select 1 from private.toolkit_reminders where email=recipient and revoked_at is not null)
    or exists(select 1 from private.audit_reminders where email=recipient and revoked_at is not null)
    or exists(select 1 from private.starter_reminders where email=recipient
     and (revoked_at is not null or opted_in_at>now()-interval '48 hours')) then
    return gen_random_uuid();
  end if;
  insert into private.starter_reminders(email,consent_text) values
    (recipient,'Email me one reminder from AI SURFER if my $497 Wave Starter checkout expires unpaid.')
    returning id into ref;
  return ref;
end $$;
revoke all on function public.request_starter_reminder(text,boolean) from public;
grant execute on function public.request_starter_reminder(text,boolean) to anon, authenticated;

create function public.stop_starter_reminders(p_id uuid)
returns void language sql security definer set search_path = '' as $$
  update private.starter_reminders set revoked_at=now()
  where email=(select email from private.starter_reminders where id=p_id) and revoked_at is null;
$$;
revoke all on function public.stop_starter_reminders(uuid) from public;
grant execute on function public.stop_starter_reminders(uuid) to anon, authenticated;
select cron.schedule('starter-reminder-retention','17 3 * * *',
  $job$delete from private.starter_reminders where opted_in_at < now()-interval '60 days' and revoked_at is null$job$);
