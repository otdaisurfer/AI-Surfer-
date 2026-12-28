create schema if not exists private;
create table private.toolkit_reminders (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  consent_text text not null,
  opted_in_at timestamptz not null default now(),
  claimed_at timestamptz,
  sent_at timestamptz,
  revoked_at timestamptz
);
alter table private.toolkit_reminders enable row level security;
revoke all on private.toolkit_reminders from public, anon, authenticated;
create index on private.toolkit_reminders(email, opted_in_at);

create function public.request_toolkit_reminder(p_email text, p_consent boolean)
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
  if exists(select 1 from private.audit_reminders where email=recipient and revoked_at is not null)
    or exists(select 1 from private.toolkit_reminders where email=recipient
     and (revoked_at is not null or opted_in_at>now()-interval '48 hours')) then
    return gen_random_uuid();
  end if;
  insert into private.toolkit_reminders(email,consent_text) values
    (recipient,'Email me one reminder from AI SURFER if my $67 AI Wave Check Toolkit checkout expires unpaid.')
    returning id into ref;
  return ref;
end $$;
revoke all on function public.request_toolkit_reminder(text,boolean) from public;
grant execute on function public.request_toolkit_reminder(text,boolean) to anon, authenticated;

create function public.stop_toolkit_reminders(p_id uuid)
returns void language sql security definer set search_path = '' as $$
  update private.toolkit_reminders set revoked_at=now()
  where email=(select email from private.toolkit_reminders where id=p_id) and revoked_at is null;
$$;
revoke all on function public.stop_toolkit_reminders(uuid) from public;
grant execute on function public.stop_toolkit_reminders(uuid) to anon, authenticated;
select cron.schedule('toolkit-reminder-retention','17 3 * * *',
  $job$delete from private.toolkit_reminders where opted_in_at < now()-interval '60 days' and revoked_at is null$job$);
