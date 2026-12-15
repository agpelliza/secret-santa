-- organizer-sign-in, task 7.2: while a request for a code is unsettled, the email's codes
-- row is marked "replacing", and no code for the email signs in (take_try answers
-- "expired"). Sending clears the mark (code_sent); a request that sent nothing is undone
-- (undo_code). A mark left by a request that never settled is reset to no code by the
-- next request, since nobody knows which code is live.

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

  insert into app.code_events (kind, network_key, email_key, had_account)
  values ('pending', p_network_key, p_email_key, p_has_account)
  returning id into v_id;
  insert into app.codes as c (email_key, replacing) values (p_email_key, true)
  on conflict (email_key) do update
    set replacing = true,
        sent_at = case when c.replacing then null else c.sent_at end,
        tries_used = case when c.replacing then 0 else c.tries_used end;
  perform app.prune_unverified(p_except_user);
  return query select 'ok'::text, v_id;
end;
$$;

create or replace function app.undo_code(p_request_id bigint) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_email_key bytea;
begin
  delete from app.code_events where id = p_request_id and kind = 'pending' returning email_key into v_email_key;
  if v_email_key is null then
    return;
  end if;
  -- Clears the mark; an email with no earlier code has no row left.
  delete from app.codes where email_key = v_email_key and sent_at is null;
  update app.codes set replacing = false where email_key = v_email_key;
end;
$$;

create or replace function app.take_try(p_email_key bytea, p_network_key bytea, p_device_hash bytea)
returns table (outcome text, tries_used int, auth_user_id uuid, check_id bigint)
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_code app.codes%rowtype;
  v_check bigint;
begin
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
