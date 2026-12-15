-- organizer-sign-in, task 4.3: a code expires 10 minutes after it was sent, by the app's
-- own clock (Supabase answers "expired" and "wrong" alike).
create or replace function app.take_try(p_email_key bytea, p_network_key bytea, p_device_hash bytea)
returns table (outcome text, tries_used int, auth_user_id uuid, check_id bigint)
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_code app.codes%rowtype;
  v_check bigint;
begin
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
  if v_code.sent_at is null or v_code.sent_at <= now() - interval '10 minutes' then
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
