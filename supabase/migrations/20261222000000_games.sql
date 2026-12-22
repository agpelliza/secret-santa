-- create-game: games and the people in them. See the change's design.md.
-- The server reads and writes both as `app`; the policies let an account reach only the
-- games it organizes. The checks repeat the rules in src/domain.

create table app.games (
  id uuid primary key default gen_random_uuid(),
  -- Nothing deletes an account that has games until participant-accounts decides how.
  organizer_id uuid not null references app.accounts on delete restrict,
  name text not null check (char_length(name) between 1 and 60),
  delivery_date date not null,
  -- The suggested budget, in whole pesos. Either end may be missing.
  budget_min int check (budget_min between 1 and 99999999),
  budget_max int check (budget_max between 1 and 99999999),
  created_at timestamptz not null default now(),
  check (budget_min <= budget_max)
);
create index games_organizer on app.games (organizer_id);

create table app.members (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references app.games on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  organizer boolean not null default false,
  plays boolean not null default true,
  -- Keeps the order people were added in.
  position bigint generated always as identity,
  check (organizer or plays)
);
create unique index members_name on app.members (game_id, lower(name));
create unique index members_organizer on app.members (game_id) where organizer;

alter table app.games enable row level security;
alter table app.members enable row level security;

grant select, insert (organizer_id, name, delivery_date, budget_min, budget_max),
  update (name, delivery_date, budget_min, budget_max) on app.games to app;
create policy organizer_games on app.games to app
  using (organizer_id = nullif(current_setting('app.account_id', true), '')::uuid);

grant select, insert (game_id, name, organizer, plays), update (name, plays), delete on app.members to app;
-- A person is reachable when their game is, under the policy above.
create policy organizer_members on app.members to app
  using (exists (select 1 from app.games g where g.id = game_id));
create policy organizer_stays on app.members as restrictive for delete to app
  using (not organizer);
