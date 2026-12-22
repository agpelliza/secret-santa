-- join-by-link: one private link per person, tied to the first device that confirms it.
-- See the change's design.md. The server reads and writes links as `app`, for the
-- organizer; devices that open a link get only what the three functions below answer.

create table app.links (
  -- The address holds this id and a check made with a key kept outside the database.
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null unique references app.members on delete cascade,
  sent boolean not null default false,
  -- SHA-256 of the secret in the cookie of the device that confirmed the link.
  device_hash bytea,
  used boolean not null generated always as (device_hash is not null) stored
);

-- The people already in games.
insert into app.links (member_id) select id from app.members where not organizer;

alter table app.links enable row level security;
grant select (id, member_id, sent, used), insert (member_id), update (sent), delete on app.links to app;
-- A link is reachable when its person is, under their own policy. The organizer has none.
create policy organizer_links on app.links to app
  using (exists (select 1 from app.members m where m.id = member_id and not m.organizer));

-- Where a link stands for the device that opens it, with only what that screen shows.
-- p_account is the account the device is signed in to, or null.
create function app.open_link(p_id uuid, p_device bytea, p_account uuid)
returns table (state text, member_id uuid, game_id uuid, name text, organizer text, game text, used boolean)
language sql stable security definer set search_path = '' as $$
  select s.state,
         case when s.state in ('here', 'organizer') then m.id end,
         case when s.state = 'organizer' then g.id end,
         case when s.state in ('unused', 'organizer') then m.name end,
         case when s.state in ('unused', 'elsewhere') then o.name end,
         case when s.state = 'unused' then g.name end,
         case when s.state = 'organizer' then l.used end
  from app.links l
  join app.members m on m.id = l.member_id
  join app.games g on g.id = m.game_id
  join app.members o on o.game_id = g.id and o.organizer
  cross join lateral (select case
    when l.device_hash = p_device then 'here'
    when g.organizer_id = p_account then 'organizer'
    when l.used then 'elsewhere'
    else 'unused' end) as s (state)
  where l.id = p_id;
$$;

-- Ties an unused link to a device, and answers whose it is. Of two devices at once, the
-- update lets one in: the other waits for it, and then finds the link used. The device
-- that already holds the link gets the same answer again.
create function app.use_link(p_id uuid, p_device bytea, p_account uuid) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_member uuid;
begin
  update app.links l set device_hash = p_device
  from app.members m join app.games g on g.id = m.game_id
  where l.id = p_id and l.device_hash is null and p_device is not null
    and m.id = l.member_id and g.organizer_id is distinct from p_account
  returning l.member_id into v_member;
  if v_member is null then
    select l.member_id into v_member from app.links l where l.id = p_id and l.device_hash = p_device;
  end if;
  return v_member;
end;
$$;

-- A game as the person whose link this device holds may see it, or null. It never says
-- where anyone's link stands.
create function app.participant_game(p_member uuid, p_device bytea) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'name', g.name, 'date', to_char(g.delivery_date, 'YYYY-MM-DD'), 'budgetMin', g.budget_min, 'budgetMax', g.budget_max,
    'people', (
      select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'organizer', p.organizer, 'plays', p.plays)
                       order by p.organizer desc, p.position)
      from app.members p where p.game_id = g.id))
  from app.links l
  join app.members m on m.id = l.member_id
  join app.games g on g.id = m.game_id
  where l.member_id = p_member and l.device_hash = p_device;
$$;

revoke execute on function app.open_link(uuid, bytea, uuid), app.use_link(uuid, bytea, uuid), app.participant_game(uuid, bytea) from public;
grant execute on function app.open_link(uuid, bytea, uuid), app.use_link(uuid, bytea, uuid), app.participant_game(uuid, bytea) to app;
