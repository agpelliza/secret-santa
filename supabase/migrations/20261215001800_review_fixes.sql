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
