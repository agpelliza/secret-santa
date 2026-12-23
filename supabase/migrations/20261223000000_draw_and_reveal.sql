-- draw-and-reveal: who gives to whom, how it is drawn, and what closes with it. See the
-- change's design.md. The server, as `app`, reads only how a game's draw stands. The pairs,
-- and who is kept apart, stay in functions that answer the draw's result to the organizer
-- and, to each person's own proof, who they give to.

alter table app.games
  -- When it was drawn, and whether with the organizer's own list instead of everyone's choices.
  add column drawn_at timestamptz,
  add column own_list boolean not null default false,
  -- Whether an ordinary draw was tried and couldn't be made. Never cleared: that would tell
  -- that somebody changed what they chose.
  add column stuck boolean not null default false,
  -- How many people were named the one time that names were given; null until then.
  add column named int;
-- Whether the person was among them.
alter table app.members add column left_out boolean not null default false;

-- `app` can't use this schema. Supabase doesn't expose it either.
create schema secret;

create table secret.pairs (
  game_id uuid not null,
  giver_id uuid primary key,
  recipient_id uuid not null unique,
  check (giver_id <> recipient_id),
  foreign key (game_id, giver_id) references app.members (game_id, id) on delete cascade,
  foreign key (game_id, recipient_id) references app.members (game_id, id) on delete cascade
);

-- That who a person gives to was seen with a link. No foreign key to the link, since a
-- replaced one is deleted, and this must outlive it. The organizer has no link, so nothing
-- is kept about them.
create table secret.seen (
  member_id uuid not null references app.members on delete cascade,
  link_id uuid not null,
  primary key (member_id, link_id)
);

alter table secret.pairs enable row level security;
alter table secret.seen enable row level security;

-- What keeps two people apart: everyone's choices, as C4 left them; or only what the
-- organizer put there, which is every suggestion, also one that both people removed, alone
-- or with whom the organizer marked.
create type secret.basis as enum ('everyone', 'suggestions', 'organizer');

-- Who may give to whom, as a square written row by row: giver g may give to recipient r
-- when the place (g - 1) * people + r is true.
create function secret.open_pairs(p_people uuid[], p_by secret.basis) returns boolean[]
language sql stable set search_path = '' as $$
  select array_agg(g.id <> r.id and not case p_by
           when 'everyone' then coalesce(mine.marked, s.yes) or coalesce(theirs.marked, s.yes)
           when 'organizer' then s.yes or coalesce(gm.organizer and mine.marked, false) or coalesce(rm.organizer and theirs.marked, false)
           when 'suggestions' then s.yes end order by g.place, r.place)
  from unnest(p_people) with ordinality as g (id, place)
  cross join unnest(p_people) with ordinality as r (id, place)
  join app.members gm on gm.id = g.id
  join app.members rm on rm.id = r.id
  left join app.choices mine on mine.member_id = g.id and mine.other_id = r.id
  left join app.choices theirs on theirs.member_id = r.id and theirs.other_id = g.id
  cross join lateral (select exists (
    select 1 from app.suggestions x
    where least(x.one_id, x.other_id) = least(g.id, r.id) and greatest(x.one_id, x.other_id) = greatest(g.id, r.id))) as s (yes);
$$;

-- Looks for a recipient whom nobody has yet for a giver, directly or by moving earlier givers
-- (an augmenting path). free is that recipient, or 0; reached_from says from which giver each
-- recipient was reached, and tried holds the giver and everyone who would have to move.
create function secret.find_free(p_open boolean[], p_recipients int[], p_giver_of int[], p_giver int,
                                 out free int, out reached_from int[], out tried int[])
language plpgsql immutable set search_path = '' as $$
declare
  n constant int := cardinality(p_recipients);
  v_at int := 1;
  r int;
begin
  free := 0;
  reached_from := array_fill(0, array[n]);
  tried := array[p_giver];
  while v_at <= cardinality(tried) loop
    foreach r in array p_recipients loop
      continue when reached_from[r] <> 0 or not p_open[(tried[v_at] - 1) * n + r];
      reached_from[r] := tried[v_at];
      if p_giver_of[r] = 0 then
        free := r;
        return;
      end if;
      tried := tried || p_giver_of[r];
    end loop;
    v_at := v_at + 1;
  end loop;
end;
$$;

-- Gives a recipient to as many people as possible. giver_of says who gives to each
-- recipient, 0 for nobody. When someone can't be placed, everyone tried for them is one of
-- those whom some best attempt leaves out: short holds them, some more than once. That
-- group doesn't depend on the order; which recipient each one gets does.
create function secret.match(p_open boolean[], p_givers int[], p_recipients int[], out giver_of int[], out short int[])
language plpgsql immutable set search_path = '' as $$
declare
  n constant int := cardinality(p_givers);
  v_gives_to int[] := array_fill(0, array[n]);
  v_found record;
  v_next int;
  v_before int;
  g int;
begin
  giver_of := array_fill(0, array[n]);
  short := '{}';
  foreach g in array p_givers loop
    v_found := secret.find_free(p_open, p_recipients, giver_of, g);
    if v_found.free = 0 then
      short := short || v_found.tried;
    end if;
    -- Back along the path, each giver takes the recipient that was reached from them.
    v_next := v_found.free;
    while v_next <> 0 loop
      giver_of[v_next] := v_found.reached_from[v_next];
      v_before := v_gives_to[giver_of[v_next]];
      v_gives_to[giver_of[v_next]] := v_next;
      v_next := v_before;
    end loop;
  end loop;
end;
$$;

-- Everyone who can be left with nobody to give to, or nobody if a result exists.
create function secret.left_out(p_people uuid[], p_by secret.basis) returns uuid[]
language sql stable set search_path = '' as $$
  select array(select distinct p_people[i]
               from secret.match(secret.open_pairs(p_people, p_by), o.all_of_them, o.all_of_them) m, unnest(m.short) i)
  from (select array(select generate_subscripts(p_people, 1)) as all_of_them) o;
$$;

-- 1 to n in an order decided by Postgres's cryptographic source of chance.
create function secret.shuffled(n int) returns int[]
language sql volatile set search_path = '' as $$
  select array_agg(i order by gen_random_uuid()) from generate_series(1, n) i;
$$;

-- Decides who gives to each recipient, when a result exists. The first shuffle that breaks
-- nothing makes every result equally likely. With many people kept apart there may be none
-- in 300; then the exact method, in random order, can still give any result, though not
-- all of them equally often.
create function secret.by_chance(p_people uuid[], p_by secret.basis) returns int[]
language plpgsql volatile set search_path = '' as $$
declare
  n constant int := cardinality(p_people);
  v_open constant boolean[] := secret.open_pairs(p_people, p_by);
  v_giver_of int[];
begin
  <<tries>>
  for i in 1..300 loop
    v_giver_of := secret.shuffled(n);
    for r in 1..n loop
      continue tries when not v_open[(v_giver_of[r] - 1) * n + r];
    end loop;
    return v_giver_of;
  end loop;
  select m.giver_of into v_giver_of from secret.match(v_open, secret.shuffled(n), secret.shuffled(n)) m;
  return v_giver_of;
end;
$$;

-- An answer that names people, in the order of the game's list.
create function secret.naming(p_answer jsonb, p_people uuid[]) returns jsonb
language sql stable set search_path = '' as $$
  select p_answer || jsonb_build_object('people', coalesce(jsonb_agg(m.id order by m.organizer desc, m.position), '[]'))
  from app.members m where m.id = any (p_people);
$$;

-- What to answer when everyone's choices leave no result, with those they leave out. Notes
-- that a draw was tried, and whom it named the only time that it does.
create function secret.refusal(p_game app.games, p_people uuid[], p_short uuid[]) returns jsonb
language plpgsql volatile set search_path = '' as $$
declare
  v_part secret.basis;
  v_short_by_part uuid[];
begin
  update app.games set stuck = true where id = p_game.id;
  -- If what the organizer put there is enough to make it impossible, it goes by that alone,
  -- and so tells nothing about the others' choices.
  foreach v_part in array '{suggestions, organizer}'::secret.basis[] loop
    v_short_by_part := secret.left_out(p_people, v_part);
    if v_short_by_part <> '{}' then
      return secret.naming(jsonb_build_object('answer', 'short', 'by', v_part), v_short_by_part);
    end if;
  end loop;
  if p_game.named is not null then
    return secret.naming(jsonb_build_object('answer', 'still', 'named', p_game.named),
      array(select m.id from app.members m where m.game_id = p_game.id and m.left_out and m.plays));
  end if;
  -- Named once in a game, and kept: names given each time would tell, try by try, who is
  -- kept apart from whom.
  update app.members set left_out = true where id = any (p_short);
  update app.games set named = cardinality(p_short) where id = p_game.id;
  return secret.naming('{"answer": "short", "by": "everyone"}', p_short);
end;
$$;

-- Draws a game for the account that organizes it, with everyone's choices or with the
-- organizer's own list. Answers `drawn`; `already`; `few`, with fewer than 3 who play;
-- `untried`, when the own list isn't open yet; or, when no result exists, `short` with whom
-- to name and by what (see secret.basis), or `still` with those named the first time and how
-- many they were. Null if it isn't this account's game.
create function app.draw(p_game uuid, p_account uuid, p_own boolean) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_game app.games;
  v_people uuid[];
  v_by secret.basis := case when p_own then 'suggestions' else 'everyone' end;
  v_short uuid[];
begin
  -- Every change to a game locks it first, so what this reads can't change under it.
  select * into v_game from app.games g where g.id = p_game and g.organizer_id = p_account for update;
  if not found then
    return null;
  end if;
  if v_game.drawn_at is not null then
    return '{"answer": "already"}';
  end if;
  v_people := array(select m.id from app.members m where m.game_id = p_game and m.plays order by m.organizer desc, m.position);
  if cardinality(v_people) < 3 then
    return '{"answer": "few"}';
  end if;
  if p_own and not v_game.stuck then
    return '{"answer": "untried"}';
  end if;

  v_short := secret.left_out(v_people, v_by);
  if v_short = '{}' then
    insert into secret.pairs (game_id, giver_id, recipient_id)
      select p_game, v_people[giver], v_people[recipient]
      from unnest(secret.by_chance(v_people, v_by)) with ordinality as result (giver, recipient);
    update app.games set drawn_at = now(), own_list = p_own where id = p_game;
    return '{"answer": "drawn"}';
  end if;

  if p_own then
    return secret.naming('{"answer": "short", "by": "suggestions"}', v_short);
  end if;
  return secret.refusal(v_game, v_people, v_short);
end;
$$;

-- Who a person gives to, for their own proof, or null. It notes that this link saw it.
create function app.reveal(p_member uuid, p_device bytea, p_account uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_person jsonb;
begin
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

-- The same as before, and how the draw stands: whether it is done, whether with the
-- organizer's own list, and with how many earlier links it was seen who the person gives to.
-- It never holds the list, nor that a draw couldn't be made.
create or replace function app.participant_game(p_member uuid, p_device bytea) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'name', g.name, 'date', to_char(g.delivery_date, 'YYYY-MM-DD'), 'budgetMin', g.budget_min, 'budgetMax', g.budget_max,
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

-- What closes with the draw. The server checks it under the game's lock, and answers so;
-- the policies and the trigger below refuse it as well.
alter type app.save_answer add value 'drawn';

create or replace function app.save_choice(p_member uuid, p_device bytea, p_account uuid, p_listed uuid[], p_marked uuid[]) returns app.save_answer
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not app.start_writing(p_member, p_device, p_account) then
    return null;
  end if;
  if exists (select 1 from app.games g join app.members m on m.game_id = g.id where m.id = p_member and g.drawn_at is not null) then
    return 'drawn';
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

create policy nobody_joins_after_the_draw on app.members as restrictive for insert to app
  with check (exists (select 1 from app.games g where g.id = game_id and g.drawn_at is null));
create policy nobody_leaves_after_the_draw on app.members as restrictive for delete to app
  using (exists (select 1 from app.games g where g.id = game_id and g.drawn_at is null));
create policy no_suggestion_after_the_draw on app.suggestions as restrictive for insert to app
  with check (exists (select 1 from app.games g where g.id = game_id and g.drawn_at is null));
create policy suggestions_stay_after_the_draw on app.suggestions as restrictive for delete to app
  using (exists (select 1 from app.games g where g.id = game_id and g.drawn_at is null));

-- A policy can't compare a row with what it was, so who plays is kept by a trigger.
create function secret.keep_who_plays() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from app.games g where g.id = new.game_id and g.drawn_at is not null) then
    raise exception 'the game is drawn, so who plays can''t change';
  end if;
  return new;
end;
$$;
create trigger who_plays_stays_after_the_draw before update of plays on app.members
  for each row when (old.plays <> new.plays) execute function secret.keep_who_plays();

revoke execute on all functions in schema secret from public;
revoke execute on function app.draw(uuid, uuid, boolean), app.reveal(uuid, bytea, uuid) from public;
grant execute on function app.draw(uuid, uuid, boolean), app.reveal(uuid, bytea, uuid) to app;
