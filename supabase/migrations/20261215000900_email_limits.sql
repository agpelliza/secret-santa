-- organizer-sign-in, task 5.1: limits per email. Pending and sent requests both count.
-- A refusal stores only the network address's keyed hash.
create or replace function app.begin_code(p_email_key bytea, p_network_key bytea, p_has_account boolean)
returns table (outcome text, request_id bigint)
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_id bigint;
  v_refusal text;
begin
  -- One request per email at a time, so two can't both pass "too soon".
  perform pg_advisory_xact_lock(hashtextextended(encode(p_email_key, 'hex'), 0));

  if exists (select 1 from app.code_events where email_key = p_email_key and kind in ('pending', 'sent')
             and created_at > now() - interval '60 seconds') then
    v_refusal := 'too_soon';
  elsif (select count(*) from app.code_events where email_key = p_email_key and kind in ('pending', 'sent')
         and created_at > now() - interval '1 hour') >= 5 then
    v_refusal := 'email_hour';
  end if;

  if v_refusal is not null then
    insert into app.code_events (kind, network_key) values ('refused', p_network_key);
    return query select v_refusal, null::bigint;
    return;
  end if;

  insert into app.code_events (kind, network_key, email_key, had_account)
  values ('pending', p_network_key, p_email_key, p_has_account)
  returning id into v_id;
  return query select 'ok'::text, v_id;
end;
$$;
