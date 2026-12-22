-- organizer-sign-in, task 3.1: asking for a code. Limits come with their own tasks.
-- Every function runs as its owner (postgres) with an empty search_path, and `app`
-- may only execute them.

revoke execute on all functions in schema app from public;
alter default privileges in schema app revoke execute on functions from public;

-- Whether an email has an account.
create function app.has_account(p_email text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from app.accounts where email = p_email);
$$;

-- The Auth user for an email, if Auth has one.
create function app.auth_user_id(p_email text) returns uuid
language sql stable security definer set search_path = '' as $$
  select id from auth.users where lower(email) = p_email limit 1;
$$;

-- Records a request for a code as pending and returns its id.
create function app.begin_code(p_email_key bytea, p_network_key bytea, p_has_account boolean)
returns table (outcome text, request_id bigint)
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_id bigint;
begin
  insert into app.code_events (kind, network_key, email_key, had_account)
  values ('pending', p_network_key, p_email_key, p_has_account)
  returning id into v_id;
  return query select 'ok'::text, v_id;
end;
$$;

-- Records which Auth user a pending request is for.
create function app.record_auth_user(p_request_id bigint, p_auth_user_id uuid) returns void
language sql volatile security definer set search_path = '' as $$
  update app.code_events set auth_user_id = p_auth_user_id where id = p_request_id and kind = 'pending';
$$;

-- After Auth sent the code: the request counts as sent, and the email's row describes
-- the new code, for the device that asked for it.
create function app.code_sent(p_request_id bigint, p_email_key bytea, p_auth_user_id uuid, p_device_hash bytea, p_timed_out boolean)
returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  update app.code_events set kind = 'sent' where id = p_request_id;
  insert into app.codes as c (email_key, auth_user_id, sent_at, tries_used, replacing, device_hash)
  values (p_email_key, p_auth_user_id, now(), 0, false, p_device_hash)
  on conflict (email_key) do update
    set auth_user_id = excluded.auth_user_id, sent_at = now(), tries_used = 0, replacing = false,
        device_hash = excluded.device_hash;
end;
$$;

grant execute on function app.has_account(text), app.auth_user_id(text),
  app.begin_code(bytea, bytea, boolean), app.record_auth_user(bigint, uuid),
  app.code_sent(bigint, bytea, uuid, bytea, boolean) to app;
