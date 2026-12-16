-- organizer-sign-in, task 7.1: signing out. The rows are deleted as `app`, through the
-- row-level policies; this only finds this device's session, whose secret `app` can't read.
create function app.session_id(p_secret_hash bytea) returns uuid
language sql stable security definer set search_path = '' as $$
  select id from app.sessions where secret_hash = p_secret_hash;
$$;

grant execute on function app.session_id(bytea) to app;
