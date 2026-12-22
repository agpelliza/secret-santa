-- organizer-sign-in, task 3.4: the 15-minute code step, judged by the server, and codes
-- accepted only on the device that asked for them.

-- Whether this device's code step is still open: its latest code was sent to this
-- device less than 15 minutes ago.
create function app.code_step(p_email_key bytea, p_device_hash bytea) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from app.codes
    where email_key = p_email_key and device_hash = p_device_hash
      and sent_at > now() - interval '15 minutes'
  );
$$;

create or replace function app.take_try(p_email_key bytea, p_network_key bytea, p_device_hash bytea)
returns table (outcome text, tries_used int, auth_user_id uuid, check_id bigint)
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_code app.codes%rowtype;
  v_check bigint;
begin
  select * into v_code from app.codes where email_key = p_email_key for update;
  insert into app.code_events (kind, network_key) values ('failed_check', p_network_key) returning id into v_check;
  if v_code.email_key is null then
    return query select 'none'::text, 0, null::uuid, v_check;
    return;
  end if;
  -- Another device asked for the latest code: no try is spent, and Auth isn't asked.
  if v_code.device_hash is distinct from p_device_hash then
    return query select 'other_device'::text, v_code.tries_used, null::uuid, v_check;
    return;
  end if;
  update app.codes set tries_used = app.codes.tries_used + 1 where email_key = p_email_key
    returning app.codes.tries_used into v_code.tries_used;
  return query select 'ok'::text, v_code.tries_used, v_code.auth_user_id, v_check;
end;
$$;

grant execute on function app.code_step(bytea, bytea) to app;
