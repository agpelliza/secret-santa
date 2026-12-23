-- profiles-and-exclusions: what people write about themselves, who the organizer suggests to
-- separate, and whom each person chose not to be drawn with. See the change's design.md.
-- The server reads and writes suggestions as `app`, for the organizer. It can't read or write
-- the rest: it gets only what the functions below answer to a person's device or, about the
-- organizer, to their account.

-- Lets a pair of people point at its game, so that it can never cross two.
alter table app.members add constraint members_in_game unique (game_id, id);

-- Whether a link replaced another one of the same person.
alter table app.links add column renewed boolean not null default false;
grant insert (renewed) on app.links to app;

-- No text means no row. The limits repeat those in src/domain/profile.ts.
create table app.profiles (
  member_id uuid primary key references app.members on delete cascade,
  about text not null check (char_length(about) between 1 and 1000)
);

create table app.wishes (
  member_id uuid not null references app.members on delete cascade,
  -- Made when the form is opened, so that sending it again adds nothing.
  id uuid not null,
  title text not null check (char_length(title) between 1 and 80),
  detail text check (char_length(detail) between 1 and 300),
  -- Keeps the order they were added in.
  position bigint generated always as identity,
  primary key (member_id, id)
);

-- What a person saved about another: whether they don't want to be drawn with them. Without a
-- row, what counts is whether the two are suggested.
create table app.choices (
  game_id uuid not null,
  member_id uuid not null,
  other_id uuid not null,
  marked boolean not null,
  -- The link it was saved with; null for the organizer. It is shown only while the person has
  -- that link, and counts either way. No foreign key, since a replaced link is deleted.
  link_id uuid,
  primary key (member_id, other_id),
  check (member_id <> other_id),
  foreign key (game_id, member_id) references app.members (game_id, id) on delete cascade,
  foreign key (game_id, other_id) references app.members (game_id, id) on delete cascade
);
create index choices_other on app.choices (other_id);

create table app.suggestions (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null,
  one_id uuid not null,
  other_id uuid not null,
  position bigint generated always as identity,
  check (one_id <> other_id),
  foreign key (game_id, one_id) references app.members (game_id, id) on delete cascade,
  foreign key (game_id, other_id) references app.members (game_id, id) on delete cascade
);
create index suggestions_game on app.suggestions (game_id);
-- A pair is the same whichever comes first.
create unique index suggestions_pair on app.suggestions (least(one_id, other_id), greatest(one_id, other_id));

alter table app.profiles enable row level security;
alter table app.wishes enable row level security;
alter table app.choices enable row level security;
alter table app.suggestions enable row level security;

grant select, insert (game_id, one_id, other_id), delete on app.suggestions to app;
-- A suggestion is reachable when its game is, under the game's own policy.
create policy organizer_suggestions on app.suggestions to app
  using (exists (select 1 from app.games g where g.id = game_id));

-- Whether whoever asks is this person: their device holds the person's link or, for the
-- organizer, their account organizes the game. The server passes only one of the two.
create function app.is_member(p_member uuid, p_device bytea, p_account uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from app.members m
    join app.games g on g.id = m.game_id
    left join app.links l on l.member_id = m.id
    where m.id = p_member and (l.device_hash = p_device or (m.organizer and g.organizer_id = p_account)));
$$;

-- The same, for someone who plays: only they have a profile and a choice.
create function app.is_player(p_member uuid, p_device bytea, p_account uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select app.is_member(p_member, p_device, p_account)
     and exists (select 1 from app.members m where m.id = p_member and m.plays);
$$;

-- Starts a write: locks the game, as every change to it does, and then checks again, since a
-- removal or a new link may have come first. False means that the asker may not write.
create function app.start_writing(p_member uuid, p_device bytea, p_account uuid) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not app.is_player(p_member, p_device, p_account) then
    return false;
  end if;
  perform 1 from app.games g join app.members m on m.game_id = g.id where m.id = p_member for update of g;
  return app.is_player(p_member, p_device, p_account);
end;
$$;

-- The profile of someone who plays, for p_member, who is in the same game; or null.
create function app.read_profile(p_person uuid, p_member uuid, p_device bytea, p_account uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'name', p.name,
    'about', (select f.about from app.profiles f where f.member_id = p.id),
    'wishes', (
      select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'title', w.title, 'detail', w.detail) order by w.position), '[]')
      from app.wishes w where w.member_id = p.id))
  from app.members m
  join app.members p on p.game_id = m.game_id and p.id = p_person and p.plays
  where m.id = p_member and app.is_member(p_member, p_device, p_account);
$$;

-- Saves a person's text, already cleaned, or deletes it if it is empty.
create function app.save_about(p_member uuid, p_device bytea, p_account uuid, p_about text) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not app.start_writing(p_member, p_device, p_account) then
    return false;
  end if;
  if p_about = '' then
    delete from app.profiles where member_id = p_member;
  else
    insert into app.profiles (member_id, about) values (p_member, p_about)
      on conflict (member_id) do update set about = excluded.about;
  end if;
  return true;
end;
$$;

-- What saving a wish or a choice can answer, besides null: these words and nothing else.
create type app.save_answer as enum ('saved', 'full', 'everyone');

-- Adds a wish, or changes it if it is there. Answers `saved`, `full`, or null.
create function app.save_wish(p_member uuid, p_device bytea, p_account uuid, p_id uuid, p_title text, p_detail text) returns app.save_answer
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not app.start_writing(p_member, p_device, p_account) then
    return null;
  end if;
  if (select count(*) from app.wishes w where w.member_id = p_member and w.id <> p_id) >= 20 then
    return 'full';
  end if;
  insert into app.wishes (member_id, id, title, detail) values (p_member, p_id, p_title, p_detail)
    on conflict (member_id, id) do update set title = excluded.title, detail = excluded.detail;
  return 'saved';
end;
$$;

-- Deletes a wish; one that isn't there is fine. False means that the asker may not.
create function app.delete_wish(p_member uuid, p_device bytea, p_account uuid, p_id uuid) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not app.start_writing(p_member, p_device, p_account) then
    return false;
  end if;
  delete from app.wishes where member_id = p_member and id = p_id;
  return true;
end;
$$;

-- Everyone else who plays, and what a person's page shows about each: what they saved with
-- the link they have now, or else whether the two are suggested. A choice saved with an
-- earlier link stays out, so nothing built on this can tell that there is one.
create function app.shown_choice(p_member uuid) returns table (id uuid, suggested boolean, marked boolean, decided boolean)
language sql stable security definer set search_path = '' as $$
  select o.id, s.suggested, coalesce(c.marked, s.suggested), c.marked is not null
  from app.members m
  join app.members o on o.game_id = m.game_id and o.id <> m.id and o.plays
  left join app.links l on l.member_id = m.id
  left join app.choices c on c.member_id = m.id and c.other_id = o.id and c.link_id is not distinct from l.id
  cross join lateral (select exists (
    select 1 from app.suggestions x
    where least(x.one_id, x.other_id) = least(m.id, o.id) and greatest(x.one_id, x.other_id) = greatest(m.id, o.id))) as s (suggested)
  where m.id = p_member;
$$;

-- What a person's page shows: who is marked, who was suggested, and whether to say that a
-- choice made with an earlier link still counts. That is said whether or not there is one.
create function app.read_choice(p_member uuid, p_device bytea, p_account uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'marked', coalesce(jsonb_agg(o.id) filter (where o.marked), '[]'),
    'suggested', coalesce(jsonb_agg(o.id) filter (where o.suggested), '[]'),
    'renewed', coalesce(bool_or(not o.decided), false)
               and exists (select 1 from app.links l where l.member_id = p_member and l.renewed))
  from app.shown_choice(p_member) o
  having app.is_player(p_member, p_device, p_account);
$$;

-- Saves whom a person marked, of those their page listed. Answers `saved`; `everyone` when
-- nobody who plays would be left unmarked, and then nothing changes; or null.
create function app.save_choice(p_member uuid, p_device bytea, p_account uuid, p_listed uuid[], p_marked uuid[]) returns app.save_answer
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not app.start_writing(p_member, p_device, p_account) then
    return null;
  end if;
  -- For whom the page didn't list, it goes by what the page would show, never by a choice
  -- saved with an earlier link: the answer would tell what that one holds.
  if not exists (
    select 1 from app.shown_choice(p_member) o
    where not case when o.id = any (p_listed) then o.id = any (p_marked) else o.marked end) then
    return 'everyone';
  end if;
  -- Everyone listed who is still in the game, playing or not.
  insert into app.choices (game_id, member_id, other_id, marked, link_id)
    select m.game_id, m.id, o.id, o.id = any (p_marked), l.id
    from app.members m
    join app.members o on o.game_id = m.game_id and o.id <> m.id
    left join app.links l on l.member_id = m.id
    where m.id = p_member and o.id = any (p_listed)
    on conflict (member_id, other_id) do update set marked = excluded.marked, link_id = excluded.link_id;
  return 'saved';
end;
$$;

-- A game as the person whose link this device holds may see it, or null. It never says where
-- anyone's link stands, nor who else wrote something: `wrote` is about the person who asks.
create or replace function app.participant_game(p_member uuid, p_device bytea) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'name', g.name, 'date', to_char(g.delivery_date, 'YYYY-MM-DD'), 'budgetMin', g.budget_min, 'budgetMax', g.budget_max,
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

revoke execute on function
  app.is_member(uuid, bytea, uuid), app.is_player(uuid, bytea, uuid), app.start_writing(uuid, bytea, uuid), app.shown_choice(uuid),
  app.read_profile(uuid, uuid, bytea, uuid), app.save_about(uuid, bytea, uuid, text),
  app.save_wish(uuid, bytea, uuid, uuid, text, text), app.delete_wish(uuid, bytea, uuid, uuid),
  app.read_choice(uuid, bytea, uuid), app.save_choice(uuid, bytea, uuid, uuid[], uuid[]) from public;
grant execute on function
  app.read_profile(uuid, uuid, bytea, uuid), app.save_about(uuid, bytea, uuid, text),
  app.save_wish(uuid, bytea, uuid, uuid, text, text), app.delete_wish(uuid, bytea, uuid, uuid),
  app.read_choice(uuid, bytea, uuid), app.save_choice(uuid, bytea, uuid, uuid[], uuid[]) to app;
