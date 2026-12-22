-- organizer-sign-in, second code review fixes.

-- A used-up code stays in place, so the code step stays open for "Mandame otro código"
-- while the accepted code can't be tried again.
create or replace function app.code_used_up(p_email_key bytea) returns void
language sql volatile security definer set search_path = '' as $$
  update app.codes set tries_used = 5, updated_at = now() where email_key = p_email_key;
$$;

-- After a send with no answer, Auth may still hold the earlier code, so a used-up earlier
-- code keeps its 5 tries used too.
create or replace function app.code_sent(p_request_id bigint, p_email_key bytea, p_auth_user_id uuid, p_device_hash bytea, p_timed_out boolean)
returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_tries int := 0;
begin
  if p_timed_out then
    select c.tries_used into v_tries from app.codes c
    where c.email_key = p_email_key and c.sent_at > now() - interval '10 minutes';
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

-- Failed checks are counted for the network under a lock, so checks at the same time
-- can't all see the old count.
create or replace function app.take_try(p_email_key bytea, p_network_key bytea, p_device_hash bytea)
returns table (outcome text, tries_used int, auth_user_id uuid, check_id bigint)
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_code app.codes%rowtype;
  v_check bigint;
begin
  perform app.delete_expired();
  perform pg_advisory_xact_lock(hashtextextended('network:' || encode(p_network_key, 'hex'), 0));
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
