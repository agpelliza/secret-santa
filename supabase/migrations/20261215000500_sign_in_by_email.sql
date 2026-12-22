-- organizer-sign-in, task 3.6: one account per email, whatever Auth user verified it.
create or replace function app.sign_in(p_auth_user_id uuid, p_email text) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  insert into app.accounts (auth_user_id, email) values (p_auth_user_id, p_email) on conflict do nothing;
  select id into v_id from app.accounts where email = p_email;
  return v_id;
end;
$$;

-- The signed-in account's own email, for My account.
create function app.account_email(p_account_id uuid) returns text
language sql stable security definer set search_path = '' as $$
  select email from app.accounts where id = p_account_id;
$$;

grant execute on function app.account_email(uuid) to app;
