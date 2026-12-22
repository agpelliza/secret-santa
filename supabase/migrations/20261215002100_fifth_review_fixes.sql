-- organizer-sign-in, fifth code review.

-- The sign-in transaction ends Auth's own sessions for the user in the database, so none
-- is left even if an HTTP logout would fail. Refresh tokens go with them (cascade).
create function app.end_auth_sessions(p_auth_user_id uuid) returns void
language sql volatile security definer set search_path = '' as $$
  delete from auth.sessions where user_id = p_auth_user_id;
$$;
revoke execute on function app.end_auth_sessions(uuid) from public;
grant execute on function app.end_auth_sessions(uuid) to app;

-- A try is given back, or a code used up, only for the code it was taken from: one sent
-- no later than the check. A newer code sent meanwhile keeps its own tries.
create or replace function app.give_back_try(p_email_key bytea, p_check_id bigint) returns void
language sql volatile security definer set search_path = '' as $$
  update app.codes c set tries_used = greatest(c.tries_used - 1, 0)
  where c.email_key = p_email_key
    and c.sent_at <= (select e.created_at from app.code_events e where e.id = p_check_id and e.kind = 'failed_check');
  delete from app.code_events where id = p_check_id and kind = 'failed_check';
$$;

drop function app.code_used_up(bytea);
create function app.code_used_up(p_email_key bytea, p_check_id bigint) returns void
language sql volatile security definer set search_path = '' as $$
  update app.codes c set tries_used = 5, updated_at = now()
  where c.email_key = p_email_key
    and c.sent_at <= (select e.created_at from app.code_events e where e.id = p_check_id and e.kind = 'failed_check');
$$;
revoke execute on function app.code_used_up(bytea, bigint) from public;
grant execute on function app.code_used_up(bytea, bigint) to app;
