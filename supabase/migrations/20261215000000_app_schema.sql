-- organizer-sign-in: the app's schema, its login role and row-level security.
-- Functions come with the tasks that test them. See the change's design.md.

create schema app;

-- The server connects as `app`. It owns nothing, can't bypass row-level security, and
-- reaches codes and counters only through security definer functions owned by postgres.
-- Its password is set outside migrations: locally by supabase/seed.sql, in production
-- by the deployment chore.
create role app login noinherit nosuperuser nocreatedb nocreaterole nobypassrls;
grant usage on schema app to app;

create table app.accounts (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique,
  email text not null unique check (email = lower(email)),
  created_at timestamptz not null default now()
);

create table app.sessions (
  id uuid primary key default gen_random_uuid(),
  secret_hash bytea not null unique,
  account_id uuid not null references app.accounts on delete cascade,
  created_at timestamptz not null default now(),
  last_used_at timestamptz not null default now()
);
create index sessions_account on app.sessions (account_id);

-- The latest code for each email, keyed by the email's keyed hash.
create table app.codes (
  email_key bytea primary key,
  auth_user_id uuid,
  sent_at timestamptz,                -- null while the first code's send is unsettled
  tries_used int not null default 0 check (tries_used between 0 and 5),
  replacing boolean not null default false,
  device_hash bytea
);

-- Counters for the limits. Keyed hashes only; never an email on a refusal.
create table app.code_events (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('refused', 'pending', 'sent', 'failed_check')),
  network_key bytea not null,
  email_key bytea,
  auth_user_id uuid,
  had_account boolean,
  created_at timestamptz not null default now(),
  check (kind <> 'refused' or (email_key is null and auth_user_id is null))
);
create index code_events_network on app.code_events (network_key, created_at);
create index code_events_email on app.code_events (email_key, created_at);
create index code_events_time on app.code_events (created_at);

alter table app.accounts enable row level security;
alter table app.sessions enable row level security;
alter table app.codes enable row level security;
alter table app.code_events enable row level security;

-- An account sees only its own row; the server records who is asking in app.account_id.
grant select on app.accounts to app;
create policy own_account on app.accounts for select to app
  using (id = nullif(current_setting('app.account_id', true), '')::uuid);

-- An account may delete its own sessions (signing out), and never read their secrets.
grant select (id, account_id, created_at, last_used_at), delete on app.sessions to app;
create policy own_sessions_read on app.sessions for select to app
  using (account_id = nullif(current_setting('app.account_id', true), '')::uuid);
create policy own_sessions_delete on app.sessions for delete to app
  using (account_id = nullif(current_setting('app.account_id', true), '')::uuid);

-- Nothing else for `app`: no grants on codes or code_events, and none by default.
revoke all on schema public from app;
