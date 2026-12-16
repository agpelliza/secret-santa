-- organizer-sign-in, fourth code review and sweep.

-- Cleanups skip rows another transaction is already deleting, so two cleanups running
-- at once never wait on each other (and can't deadlock with the locks around them).
create or replace function app.delete_expired() returns void
language sql volatile security definer set search_path = '' as $$
  delete from app.code_events where id in (
    select id from app.code_events where created_at < now() - interval '24 hours'
    for update skip locked);
  delete from app.codes where email_key in (
    select email_key from app.codes where coalesce(sent_at, updated_at) < now() - interval '24 hours'
    for update skip locked);
$$;

create or replace function app.delete_expired_sessions() returns void
language sql volatile security definer set search_path = '' as $$
  delete from app.sessions where id in (
    select id from app.sessions where last_used_at < now() - interval '400 days'
    for update skip locked);
$$;

-- take_try takes the network's lock before anything else, as begin_code does, so a code
-- check and a code request from one network lock in the same order.
create or replace function app.take_try(p_email_key bytea, p_network_key bytea, p_device_hash bytea)
returns table (outcome text, tries_used int, auth_user_id uuid, check_id bigint)
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_code app.codes%rowtype;
  v_check bigint;
begin
  perform pg_advisory_xact_lock(hashtextextended('network:' || encode(p_network_key, 'hex'), 0));
  perform app.delete_expired();
  -- A network with 30 failed checks this hour can't check codes: no try is counted.
  if (select count(*) from app.code_events where network_key = p_network_key
      and kind = 'failed_check' and created_at > now() - interval '1 hour') >= 30 then
    return query select 'network'::text, 0, null::uuid, null::bigint;
    return;
  end if;
  -- The row lock makes tries for one email queue here, so at most 5 reach Auth.
  select * into v_code from app.codes where email_key = p_email_key for update;
  insert into app.code_events (kind, network_key) values ('failed_check', p_network_key) returning id into v_check;
  if v_code.email_key is null then
    return query select 'none'::text, 0, null::uuid, v_check;
    return;
  end if;
  if v_code.device_hash is distinct from p_device_hash then
    return query select 'other_device'::text, v_code.tries_used, null::uuid, v_check;
    return;
  end if;
  if v_code.replacing or v_code.sent_at is null or v_code.sent_at <= now() - interval '10 minutes' then
    return query select 'expired'::text, v_code.tries_used, null::uuid, v_check;
    return;
  end if;
  if v_code.tries_used >= 5 then
    return query select 'used_up'::text, v_code.tries_used, null::uuid, v_check;
    return;
  end if;
  update app.codes set tries_used = app.codes.tries_used + 1 where email_key = p_email_key
    returning app.codes.tries_used into v_code.tries_used;
  return query select 'ok'::text, v_code.tries_used, v_code.auth_user_id, v_check;
end;
$$;
