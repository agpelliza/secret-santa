-- data-retention: when games and unused accounts are deleted, and the daily cleanup.

-- Today's date where the app is used, at a given moment.
create function secret.today(p_moment timestamptz) returns date
language sql immutable set search_path = '' as $$
  select (p_moment at time zone 'America/Argentina/Buenos_Aires')::date;
$$;

-- The day a game is deleted. In a shorter month, its last day.
create function app.deletion_date(p_delivery date, p_months int) returns date
language sql immutable set search_path = '' as $$
  select (p_delivery + make_interval(months => p_months))::date;
$$;

alter table app.games add keep_months int not null default 12 check (keep_months in (1, 3, 6, 12, 24));
alter table app.games add delete_on date not null generated always as (app.deletion_date(delivery_date, keep_months)) stored;
create index games_delete_on on app.games (delete_on);
-- The policy organizer_games limits all of these to the organizer's own games.
grant insert (keep_months), update (keep_months), delete on app.games to app;

-- A date with no time: it only has to tell whether a year passed.
alter table app.accounts add last_used_on date not null default secret.today(now());

-- Deletes the games whose day came. If somebody moves a game's date while this waits for it,
-- Postgres looks at the row again and leaves it.
create function secret.clean_up_games(p_moment timestamptz) returns int
language plpgsql volatile set search_path = '' as $$
declare
  v_games int;
begin
  delete from app.games where delete_on <= secret.today(p_moment);
  get diagnostics v_games = row_count;
  return v_games;
end;
$$;

-- Whether a code was sent to a user of Auth in the last 24 hours, or is being sent. Deleting
-- the user then would have the right code refused.
create function secret.code_on_its_way(p_user uuid, p_moment timestamptz) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from app.code_events e where e.auth_user_id = p_user and (
        (e.kind = 'sent' and e.created_at > p_moment - interval '24 hours')
     or (e.kind = 'pending' and e.created_at > p_moment - interval '2 minutes')));
$$;

-- It is asked once for each user, so it can't read every event each time.
create index code_events_user on app.code_events (auth_user_id);

-- The same as before, with that rule in one place.
create or replace function app.prune_unverified(p_except_user uuid) returns void
language sql volatile security definer set search_path = '' as $$
  delete from auth.users u
  where u.id in (
    select c.id from auth.users c
    where c.created_at < now() - interval '1 hour'
      and c.id is distinct from p_except_user
      and not exists (select 1 from app.accounts a where a.auth_user_id = c.id)
      and not secret.code_on_its_way(c.id, now())
    order by c.created_at
    limit 20
  );
  delete from auth.audit_log_entries where created_at < now() - interval '24 hours';
$$;

-- Deletes the accounts with no games that nobody used for a year, and their users in Auth,
-- which also have the email. Keeps those with a code on its way. Skips those in use at this moment.
create function secret.clean_up_accounts(p_moment timestamptz) returns int
language plpgsql volatile set search_path = '' as $$
declare
  v_users uuid[];
begin
  with gone as (
    delete from app.accounts where id in (
      select a.id from app.accounts a
      where a.last_used_on < (secret.today(p_moment) - interval '1 year')::date
        and not exists (select 1 from app.games g where g.organizer_id = a.id)
        and not secret.code_on_its_way(a.auth_user_id, p_moment)
      for update of a skip locked
    ) returning auth_user_id
  )
  select coalesce(array_agg(auth_user_id), '{}') into v_users from gone;
  delete from auth.users where id = any(v_users);
  return cardinality(v_users);
end;
$$;

-- What the daily cleanup calls. They take nothing, so `app` can't choose what they delete.
create function app.clean_up_games() returns int
language sql volatile security definer set search_path = '' as $$
  select secret.clean_up_games(now());
$$;

create function app.clean_up_accounts() returns int
language sql volatile security definer set search_path = '' as $$
  select secret.clean_up_accounts(now());
$$;

create function app.clean_up_sign_ins() returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  perform app.delete_expired();
  perform app.delete_expired_sessions();
  perform app.prune_unverified(null);
end;
$$;

-- Lock order: a deletion locks the game or the account first, and then what hangs from it.
-- Whatever else touches two of these goes in the same order, or they could block each other.

create function app.note_use(p_account_id uuid) returns void
language sql volatile security definer set search_path = '' as $$
  update app.accounts set last_used_on = secret.today(now())
  where id = p_account_id and last_used_on < secret.today(now());
$$;

create or replace function app.start_session(p_account_id uuid, p_secret_hash bytea) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  perform app.note_use(p_account_id);
  perform app.delete_expired_sessions();
  insert into app.sessions (account_id, secret_hash) values (p_account_id, p_secret_hash);
end;
$$;

create or replace function app.session_account(p_secret_hash bytea) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_account uuid;
begin
  perform app.note_use(s.account_id) from app.sessions s
  where s.secret_hash = p_secret_hash and s.last_used_at >= now() - interval '400 days';
  perform app.delete_expired_sessions();
  update app.sessions set last_used_at = now()
  where secret_hash = p_secret_hash and last_used_at < now() - interval '1 hour';
  select account_id into v_account from app.sessions where secret_hash = p_secret_hash;
  return v_account;
end;
$$;

create or replace function app.reveal(p_member uuid, p_device bytea, p_account uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_person jsonb;
begin
  -- The game before the link, as its deletion does. Those who look at once don't wait for each other.
  perform 1 from app.games g join app.members m on m.game_id = g.id where m.id = p_member for key share of g;
  -- Holds the link, so that a new one can't come between the check, the answer and the note.
  perform 1 from app.links l where l.member_id = p_member for key share;
  if not app.is_member(p_member, p_device, p_account) then
    return null;
  end if;
  select jsonb_build_object('id', r.id, 'name', r.name) into v_person
    from secret.pairs x join app.members r on r.id = x.recipient_id where x.giver_id = p_member;
  if v_person is not null then
    insert into secret.seen (member_id, link_id)
      select l.member_id, l.id from app.links l where l.member_id = p_member on conflict do nothing;
  end if;
  return v_person;
end;
$$;

-- The same as before, with the day the game is deleted.
create or replace function app.participant_game(p_member uuid, p_device bytea) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'name', g.name, 'date', to_char(g.delivery_date, 'YYYY-MM-DD'), 'deleteOn', to_char(g.delete_on, 'YYYY-MM-DD'),
    'budgetMin', g.budget_min, 'budgetMax', g.budget_max,
    'drawn', g.drawn_at is not null, 'ownList', g.own_list,
    'seen', (select count(*) from secret.seen s where s.member_id = m.id and s.link_id <> l.id),
    'wrote', exists (select 1 from app.profiles f where f.member_id = m.id) or exists (select 1 from app.wishes w where w.member_id = m.id),
    'people', (
      select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'organizer', p.organizer, 'plays', p.plays)
                       order by p.organizer desc, p.position)
      from app.members p where p.game_id = g.id))
  from app.links l
  join app.members m on m.id = l.member_id
  join app.games g on g.id = m.game_id
  where l.member_id = p_member and l.device_hash = p_device;
$$;

revoke execute on function secret.today(timestamptz), secret.code_on_its_way(uuid, timestamptz), secret.clean_up_games(timestamptz), secret.clean_up_accounts(timestamptz),
  app.deletion_date(date, int), app.clean_up_games(), app.clean_up_accounts(), app.clean_up_sign_ins(), app.note_use(uuid) from public;
-- deletion_date too: writing a game works out its day with it.
grant execute on function app.deletion_date(date, int), app.clean_up_games(), app.clean_up_accounts(), app.clean_up_sign_ins() to app;
