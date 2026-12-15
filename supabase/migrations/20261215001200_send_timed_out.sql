-- organizer-sign-in, task 5.5: when Auth doesn't answer in time the code counts as sent,
-- and the tries used carry over from the earlier code if it was still live (under 10
-- minutes, tries left), since Auth may hold either code.
create or replace function app.code_sent(p_request_id bigint, p_email_key bytea, p_auth_user_id uuid, p_device_hash bytea, p_timed_out boolean)
returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_tries int := 0;
begin
  if p_timed_out then
    select c.tries_used into v_tries from app.codes c
    where c.email_key = p_email_key and c.sent_at > now() - interval '10 minutes' and c.tries_used < 5;
    v_tries := coalesce(v_tries, 0);
  end if;
  update app.code_events set kind = 'sent' where id = p_request_id;
  insert into app.codes as c (email_key, auth_user_id, sent_at, tries_used, replacing, device_hash)
  values (p_email_key, p_auth_user_id, now(), v_tries, false, p_device_hash)
  on conflict (email_key) do update
    set auth_user_id = excluded.auth_user_id, sent_at = now(), tries_used = v_tries, replacing = false,
        device_hash = excluded.device_hash;
end;
$$;
