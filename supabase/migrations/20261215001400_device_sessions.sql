-- organizer-sign-in, task 6: device sessions last 400 days from their last use.

-- Deletes sessions unused for more than 400 days. Every function that touches sessions
-- calls it first.
create function app.delete_expired_sessions() returns void
language sql volatile security definer set search_path = '' as $$
  delete from app.sessions where last_used_at < now() - interval '400 days';
$$;

create or replace function app.start_session(p_account_id uuid, p_secret_hash bytea) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  perform app.delete_expired_sessions();
  insert into app.sessions (account_id, secret_hash) values (p_account_id, p_secret_hash);
end;
$$;

-- The account a device session belongs to, if it was used in the last 400 days. Moves
-- its last use on when that is more than an hour old, restarting the 400 days.
drop function app.session_account(bytea);
create function app.session_account(p_secret_hash bytea) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_account uuid;
begin
  perform app.delete_expired_sessions();
  update app.sessions set last_used_at = now()
  where secret_hash = p_secret_hash and last_used_at < now() - interval '1 hour';
  select account_id into v_account from app.sessions where secret_hash = p_secret_hash;
  return v_account;
end;
$$;

grant execute on function app.session_account(bytea) to app;
