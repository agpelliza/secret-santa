-- organizer-sign-in, task 5.3: daily limits across the app, checked in the spec's order:
-- per email, per network, then per day. 30 code emails a day, of which at most 20 go to
-- emails with no account, so at least 10 are left for existing accounts.
create or replace function app.begin_code(p_email_key bytea, p_network_key bytea, p_has_account boolean)
returns table (outcome text, request_id bigint)
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_id bigint;
  v_refusal text;
begin
  -- Requests that could pass a limit together queue here, always locked in this order.
  perform pg_advisory_xact_lock(hashtextextended('daily', 0));
  perform pg_advisory_xact_lock(hashtextextended('network:' || encode(p_network_key, 'hex'), 0));
  perform pg_advisory_xact_lock(hashtextextended('email:' || encode(p_email_key, 'hex'), 0));

  if exists (select 1 from app.code_events where email_key = p_email_key and kind in ('pending', 'sent')
             and created_at > now() - interval '60 seconds') then
    v_refusal := 'too_soon';
  elsif (select count(*) from app.code_events where email_key = p_email_key and kind in ('pending', 'sent')
         and created_at > now() - interval '1 hour') >= 5 then
    v_refusal := 'email_hour';
  elsif (select count(*) from app.code_events where network_key = p_network_key
         and kind in ('pending', 'sent', 'refused') and created_at > now() - interval '1 hour') >= 20
     or (select count(*) from app.code_events where network_key = p_network_key
         and kind = 'failed_check' and created_at > now() - interval '1 hour') >= 30 then
    v_refusal := 'network';
  elsif (select count(*) from app.code_events where kind in ('pending', 'sent')
         and created_at > now() - interval '24 hours') >= 30 then
    v_refusal := 'daily';
  elsif not p_has_account and (select count(*) from app.code_events where kind in ('pending', 'sent')
         and had_account = false and created_at > now() - interval '24 hours') >= 20 then
    v_refusal := 'daily';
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
