-- organizer-sign-in, code review fixes.

-- The account's email is read through row-level security (own row only), not a
-- definer function that would hand out any account's email.
drop function app.account_email(uuid);

-- After Auth accepted a code but signing in failed, the code is used up: its row goes,
-- and the try stays counted (unlike code_right, which also uncounts the failed check).
create function app.code_used_up(p_email_key bytea) returns void
language sql volatile security definer set search_path = '' as $$
  delete from app.codes where email_key = p_email_key;
$$;

revoke execute on function app.code_used_up(bytea) from public;
grant execute on function app.code_used_up(bytea) to app;

-- A codes row gets the time it last changed, so a row whose request never settled (no
-- sent_at) is still deleted 24 hours on.
alter table app.codes add column updated_at timestamptz not null default now();

create or replace function app.delete_expired() returns void
language sql volatile security definer set search_path = '' as $$
  delete from app.code_events where created_at < now() - interval '24 hours';
  delete from app.codes where coalesce(sent_at, updated_at) < now() - interval '24 hours';
$$;

-- begin_code now names the email's Auth user (if it has one) on the pending request from
-- the start, so another request's pruning spares it before record_auth_user runs.
create or replace function app.begin_code(p_email_key bytea, p_network_key bytea, p_has_account boolean, p_except_user uuid)
returns table (outcome text, request_id bigint)
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_id bigint;
  v_refusal text;
begin
  -- Requests that could pass a limit together queue here, always locked in this order.
  perform pg_advisory_xact_lock(hashtextextended('daily', 0));
  perform pg_advisory_xact_lock(hashtextextended('network:' || encode(p_network_key, 'hex'), 0));
  perform pg_advisory_xact_lock(hashtextextended('email:' || encode(p_email_key, 'hex'), 0));
  perform app.delete_expired();

  if exists (select 1 from app.code_events where email_key = p_email_key and kind in ('pending', 'sent')
             and created_at > now() - interval '60 seconds') then
    v_refusal := 'too_soon';
  elsif (select count(*) from app.code_events where email_key = p_email_key and kind in ('pending', 'sent')
         and created_at > now() - interval '1 hour') >= 5 then
    v_refusal := 'email_hour';
  elsif (select count(*) from app.code_events where network_key = p_network_key
         and kind in ('pending', 'sent', 'refused') and created_at > now() - interval '1 hour') >= 20
     or (select count(*) from app.code_events where network_key = p_network_key
         and kind = 'failed_check' and created_at > now() - interval '1 hour') >= 30 then
    v_refusal := 'network';
  elsif (select count(*) from app.code_events where kind in ('pending', 'sent')
         and created_at > now() - interval '24 hours') >= 30 then
    v_refusal := 'daily';
  elsif not p_has_account and (select count(*) from app.code_events where kind in ('pending', 'sent')
         and had_account = false and created_at > now() - interval '24 hours') >= 20 then
    v_refusal := 'daily';
  end if;

  if v_refusal is not null then
    insert into app.code_events (kind, network_key) values ('refused', p_network_key);
    return query select v_refusal, null::bigint;
    return;
  end if;

  insert into app.code_events (kind, network_key, email_key, had_account, auth_user_id)
  values ('pending', p_network_key, p_email_key, p_has_account, p_except_user)
  returning id into v_id;
  insert into app.codes as c (email_key, replacing, updated_at) values (p_email_key, true, now())
  on conflict (email_key) do update
    set replacing = true, updated_at = now(),
        sent_at = case when c.replacing then null else c.sent_at end,
        tries_used = case when c.replacing then 0 else c.tries_used end;
  perform app.prune_unverified(p_except_user);
  return query select 'ok'::text, v_id;
end;
$$;

create or replace function app.code_sent(p_request_id bigint, p_email_key bytea, p_auth_user_id uuid, p_device_hash bytea, p_timed_out boolean)
returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_tries int := 0;
begin
  if p_timed_out then
    select c.tries_used into v_tries from app.codes c
    where c.email_key = p_email_key and c.sent_at > now() - interval '10 minutes' and c.tries_used < 5;
    v_tries := coalesce(v_tries, 0);
  end if;
  update app.code_events set kind = 'sent' where id = p_request_id;
  insert into app.codes as c (email_key, auth_user_id, sent_at, tries_used, replacing, device_hash, updated_at)
  values (p_email_key, p_auth_user_id, now(), v_tries, false, p_device_hash, now())
  on conflict (email_key) do update
    set auth_user_id = excluded.auth_user_id, sent_at = now(), tries_used = v_tries, replacing = false,
        device_hash = excluded.device_hash, updated_at = now();
end;
$$;

-- Sessions unused for 400 days are deleted on every session lookup; the index keeps
-- that a short range scan instead of a pass over every session.
create index sessions_last_used on app.sessions (last_used_at);
