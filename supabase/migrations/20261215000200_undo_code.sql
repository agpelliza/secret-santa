-- organizer-sign-in, task 3.2: undoing a request that sent nothing, so it counts toward no limit.
create function app.undo_code(p_request_id bigint) returns void
language sql volatile security definer set search_path = '' as $$
  delete from app.code_events where id = p_request_id and kind = 'pending';
$$;

grant execute on function app.undo_code(bigint) to app;
