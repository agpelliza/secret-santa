-- organizer-sign-in, task 4.4: when Auth can't check a code, the try doesn't count.
create function app.give_back_try(p_email_key bytea, p_check_id bigint) returns void
language sql volatile security definer set search_path = '' as $$
  update app.codes set tries_used = greatest(tries_used - 1, 0) where email_key = p_email_key;
  delete from app.code_events where id = p_check_id and kind = 'failed_check';
$$;

grant execute on function app.give_back_try(bytea, bigint) to app;
