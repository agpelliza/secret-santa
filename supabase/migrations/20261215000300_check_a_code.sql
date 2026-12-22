-- organizer-sign-in, task 4.1: checking a code, signing in, and device sessions.

-- Counts a try before the app asks Auth, and records a failed check for the network
-- (taken back by code_right if the code is right). Locks the email's row, so tries
-- made at the same time queue here.
create function app.take_try(p_email_key bytea, p_network_key bytea, p_device_hash bytea)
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
  update app.codes set tries_used = app.codes.tries_used + 1 where email_key = p_email_key
    returning app.codes.tries_used into v_code.tries_used;
  return query select 'ok'::text, v_code.tries_used, v_code.auth_user_id, v_check;
end;
$$;

-- After Auth accepted the code: the code is used up, and that check didn't fail.
create function app.code_right(p_email_key bytea, p_check_id bigint) returns void
language sql volatile security definer set search_path = '' as $$
  delete from app.codes where email_key = p_email_key;
  delete from app.code_events where id = p_check_id and kind = 'failed_check';
$$;

-- The account for an Auth user, created the first time its code is verified.
create function app.sign_in(p_auth_user_id uuid, p_email text) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  insert into app.accounts (auth_user_id, email) values (p_auth_user_id, p_email) on conflict do nothing;
  select id into v_id from app.accounts where auth_user_id = p_auth_user_id;
  return v_id;
end;
$$;

-- A device session; only the hash of its secret is stored.
create function app.start_session(p_account_id uuid, p_secret_hash bytea) returns void
language sql volatile security definer set search_path = '' as $$
  insert into app.sessions (account_id, secret_hash) values (p_account_id, p_secret_hash);
$$;

-- The account a device session belongs to, if any.
create function app.session_account(p_secret_hash bytea) returns uuid
language sql stable security definer set search_path = '' as $$
  select account_id from app.sessions where secret_hash = p_secret_hash;
$$;

grant execute on function app.take_try(bytea, bytea, bytea), app.code_right(bytea, bigint),
  app.sign_in(uuid, text), app.start_session(uuid, bytea), app.session_account(bytea) to app;
