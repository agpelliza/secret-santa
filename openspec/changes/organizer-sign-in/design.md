## Context

The scaffold has a Next.js 16 app with next-intl, Vitest, Playwright, and an
unused local Supabase configuration:
- the Data API is off;
- public sign-up is off;
- codes are 6 digits and expire after 10 minutes.

See proposal.md for why. The architecture is fixed by `docs/technical-design.md`,
section Identity:
- the browser talks only to the app;
- the app reaches Postgres through a role that respects row-level security;
- Supabase Auth only sends and checks codes;
- the app issues its own device sessions.

Nothing has been deployed. Everything here runs against local Supabase. Settings
for the hosted project come with the deployment chore.

## Goals / Non-Goals

**Goals:**
- Sign-in, remembered devices and signing out, as in the specs.
- The patterns every later change reuses:
  - the database role and how each request records who is asking;
  - migrations;
  - server actions with server-side checks;
  - messages;
  - tests against local Supabase, including reading caught emails.

**Non-Goals:**
- Deployment, the production domain and the production Supabase settings: a later
  chore, which also measures the speed target.
- Personal links and their device sessions (C3), though the sessions table is
  shaped to take them.
- Account profile, name and deleting an account (C10).
- English (C12), and installing the app (C13).
- The daily job.

## Decisions

### Supabase Auth over HTTP, without its client library

The server calls Auth's HTTP API with `fetch`:
- `POST /auth/v1/admin/users` creates the Auth user for an email that has none. It
  sets `email_confirm: true`, so Auth sends a sign-in code rather than a sign-up
  confirmation.
- `DELETE /auth/v1/admin/users/{id}` removes that user again if the code can't be
  sent.
- `POST /auth/v1/otp` sends the code, with `create_user: false`.
- `POST /auth/v1/verify` checks it, with `type: "email"`.
- `POST /auth/v1/logout` ends the session Auth creates on success.

The app's device session replaces Auth's, so nothing of Auth's reaches the browser.

How Auth's answers are read:
- **When checking a code:**
  - a 4xx answer saying the code is invalid or expired is a wrong try;
  - a 429, a 5xx or a timeout of 10 seconds is "can't be checked", and the try
    is given back.
- **When sending a code:** any failure is "can't be sent".

- *Why:* `@supabase/supabase-js` brings several packages and browser-oriented
  session handling we would have to turn off. A few calls are easy to read, test and
  keep up to date.
- *Alternative:* supabase-js with persistence off. More code to update for years,
  for no gain.

### Order of a code request

1. The address is trimmed, lower-cased and checked.
2. `has_account(email)` says whether it has an account.
3. `begin_code` checks every limit, in the spec's order, and answers one of:
   - **`refused`**, with the limit. Nothing about the email is stored; only the
     network address's keyed hash is counted.
   - **`silent`**: the email has no account and the new emails' daily share is
     used up. The app stores the keyed hashes it would store for a real send,
     including a `codes` row marked `silent`, so later tries are counted the same
     way. It creates no Auth user and sends nothing.
   - **`ok`**: the request is recorded as pending, carrying the email's keyed hash.
4. On `ok`, the app finds the Auth user (through `auth_user_id(email)`), or creates
   one, and Auth sends the code.
5. If Auth sends it, `code_sent` replaces the email's `codes` row: a fresh
   `sent_at`, 0 tries used, and the Auth user id.
6. If sending fails, `undo_code` deletes the pending record, and a user created in
   step 4 is deleted. The earlier `codes` row was never touched, so an earlier code
   keeps its tries and expiry, and a failure uses up no limit.
7. Whatever the outcome, `sent`, `silent` or `refused`, the response is held until
   at least 1.5 seconds after the request arrived. The time taken then doesn't show
   whether Auth had to create a user, or whether anything was sent at all.

Steps 3–7 are the same for the first code and for "Mandame otro código". Both set
the `__Host-sign-in` cookie again on `sent` and `silent`, so the 15 minutes
restart from the latest code.

### Database access: the `postgres` driver and an `app` role

The server connects with `postgres` (porsager/postgres; no dependencies of its own)
as a login role `app`:
- the role does not own tables and cannot bypass row-level security;
- each request runs in a transaction that first sets `app.account_id` with
  `set_config(..., true)`;
- policies compare rows against that setting;
- `prepare: false` keeps it working behind Supabase's transaction pooler.

Locally, `supabase/seed.sql` gives `app` a known password. In production the
deployment chore sets it as a secret.
- *Alternative:* connecting as `postgres` and running `SET ROLE`. A mistake in the
  app could undo that `SET ROLE`, which is weaker than a role that never had the
  rights.

Schema `app`, created by the first migration:

| Table | Holds | Reached by `app` through |
|---|---|---|
| `accounts` | Auth user id (unique), email (lower case, unique), created | `sign_in`; then RLS: own row only |
| `sessions` | id, SHA-256 of the secret, account, created, last used | the definer functions below; RLS lets an account delete its own rows |
| `codes` | keyed hash of the email, Auth user id (none when silent), when the latest code was sent, tries used, silent or not | definer functions only |
| `code_events` | kind (refused, pending, sent, silent, wrong), keyed hash of the network address, keyed hash of the email (never on refusals), whether the email had an account, time | definer functions only |

The functions run as their owner (`security definer`) with a fixed `search_path`,
and `app` may only execute them:
- **`has_account(email)`** and **`auth_user_id(email)`** read `accounts` and
  `auth.users`, and return only a boolean or an id.
- **`begin_code(email_key, network_key, has_account)`** checks the limits under
  transaction-level advisory locks:
  - one for the network address and email;
  - one global lock for the daily counts, so two requests can't both take the last
    email.

  Pending and completed sends both count toward the limits. Every call also deletes
  `code_events` and `codes` rows older than 24 hours, and runs `prune_unverified`.
- **`code_sent(email_key, user_id)`** marks the pending request as sent, and
  replaces the `codes` row as step 5 says.
- **`undo_code(...)`** deletes the pending request only.
- **`sign_in(user_id, email)`** creates the account if there is none and returns its
  id:
  - `accounts` is unique on the Auth user id and on the email;
  - it inserts `on conflict do nothing`, then selects;
  - so two devices verifying the first code at once get the same account.
- **`take_try(email_key, network_key)`** runs before the app asks Auth. It locks the
  email's `codes` row (`SELECT ... FOR UPDATE`), and returns one of:
  - `network`, when the address has too many wrong codes. No try is counted.
  - `none`, when there is no `codes` row (nothing asked in the last 24 hours, or the
    sign-in cookie outlived its code). It is answered as an expired code, and Auth
    isn't called.
  - `expired` or `used_up`.
  - `silent`, when the row is marked silent. The same statement counts the try, and
    the app answers it as a wrong code, without calling Auth.
  - `ok`. The same statement adds the try and records a `wrong` event for the
    network.

  So tries are spent as they are made, and parallel tries queue on the row lock.
  Supabase answers "expired" and "wrong" with the same error, so expiry comes from
  the app's own clock, `codes.sent_at`. Code checks are also held to the 1.5-second
  minimum.
- **`code_right(email_key, network_key)`**, after Auth accepts, deletes the `codes`
  row and that `wrong` event.
- **`give_back_try(...)`**, when Auth can't be reached, undoes the try and the event.
- **`prune_unverified(except_user)`** deletes up to 20 Auth users from `auth.users`
  that have no account and no code sent in the last 24 hours. It never deletes the
  user being signed in. It also deletes Auth audit log entries older than 24 hours.
  It is owned by `postgres`, which may delete from the `auth` schema.
- **`start_session(account_id, secret_hash)`** creates a session, and deletes every
  session unused for more than 400 days.
- **`session_account(secret_hash)`** returns the account if the session was used in
  the last 400 days, and deletes it otherwise. It moves `last_used` on when that is
  more than an hour old.

Keyed hashes are HMAC-SHA256 with a server secret `LIMITS_KEY`. A leaked table
then gives away neither emails nor addresses.
- If the key is missing or shorter than 32 bytes, the app refuses every code
  request and check with "can't be sent" or "can't be checked", and logs why.
  Limits never run without a key.
- `tests/support/env.mjs` generates a random key for each local and CI run.
- Production gets one in the deployment chore.

### Network address

On Vercel, `x-real-ip` is set by the platform and can be trusted. The app reads it
only when `TRUST_PROXY_HEADERS=1`, which is set on Vercel and in tests. Without it,
every request shares one key, which is safe: it only makes limits stricter.

The address is normalized before it is hashed:
- IPv4 is used whole;
- IPv6 is cut to its /64 prefix;
- an IPv4-mapped IPv6 address counts as the IPv4 address.

A unit test covers the grouping.

### Device sessions

- **The secret:** 32 random bytes from `crypto.randomBytes`. The cookie is
  `__Host-session`: `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, with a
  `Max-Age` of 400 days.
- **Renewal:** Next.js's request proxy (`src/proxy.ts`) sets the same cookie
  again, with a fresh `Max-Age`, on every page request that carries it.
- **Signing out:**
  - "Cerrar sesión" deletes this session's row and the cookie.
  - "Cerrar sesión en todos los dispositivos" deletes every row of the account
    (allowed by RLS), and the cookie.
- Chromium treats `http://localhost` as secure, so the same cookie works in tests.

### The sign-in flow and redirects

- **Pages:** `/` (home), `/sign-in` (email step, then code step), `/games`,
  `/account`.
- **Server actions and forms:** server actions behind plain `<form>`s, so the
  pages work before JavaScript loads. Next.js checks the request's origin on
  server actions. Errors come back through `useActionState`. Plural messages use
  ICU plurals ("Te queda 1 intento." / "Te quedan {n} intentos.").
- **Between the two steps:** the email is kept in a cookie `__Host-sign-in`:
  `HttpOnly`, `Secure`, `SameSite=Lax`, 15 minutes, set again with each code
  sent or silently not sent. It is not in the address bar,
  so personal data never goes in URLs. A code step whose cookie is gone returns to
  the email step with the spec's message.
- **Redirects without making public pages dynamic:**
  - The proxy, which never touches the database, redirects `/` and `/sign-in` to
    `/games` when a session cookie is present. The home page stays static, as the
    technical design asks.
  - `/games` and `/account` check the session on the server. A page can't change
    cookies while it renders, so when the session is invalid (revoked, or unused for
    400 days) they redirect to a route handler, `/session/expired`.
  - That handler checks the session again:
    - if it is valid after all, it redirects to `/games`;
    - otherwise it deletes the cookie and redirects to `/sign-in`.

    With the cookie gone, the proxy no longer redirects, so the device stays on
    `/sign-in`. A link to the handler can't sign anyone out, because it only ever
    deletes a cookie that is already invalid.
  - An end-to-end test opens `/`, `/sign-in` and `/games` on a revoked device and
    checks each ends on `/sign-in`, without a loop.
- **Caching:** `/sign-in`, `/games` and `/account` are dynamic and sent with
  `Cache-Control: private, no-store`.
- **Email validation:** a deliberately simple check (something@something.something,
  at most 254 characters). Auth decides the rest.

### Code email

`supabase/templates/code.html` is in Spanish:
- the subject is "Tu código para entrar: {{ .Token }}";
- the body has the code, "Vence en 10 minutos." and "Si no pediste este código,
  ignorá este email";
- it has no link.

It is used for both the `magic_link` and `confirmation` templates. Locally, Auth
sends through the email catcher's SMTP with the sender name "Amigo invisible", as
production will through Resend. Local Auth limits (`email_sent`,
`sign_in_sign_ups`, `token_verifications`) are raised well above the app's own, so
the app's limits are the ones the tests exercise. The deployment chore must do the
same on the hosted project: there every call comes from one server address.

### Messages and look

- **Text:** every visible string goes in `messages/es-AR.json`. The name "Amigo
  invisible" appears only there and in the email template.
- **Tokens:** the prototype's become CSS custom properties in `globals.css`.
- **Components:** the few components the prototype lists, as plain React and CSS,
  with no UI library.

### Tests

- **Starting Supabase:** `harness.yaml`'s `tests.setup` and the CI workflow run
  `npx supabase start` (without Studio, Storage, Realtime, Edge Functions and
  analytics) and `npx supabase db reset`. Then `node tests/support/env.mjs` writes
  `.env.local` from `supabase status`, with a fresh `LIMITS_KEY` and
  `TRUST_PROXY_HEADERS=1`. `vitest.config.ts` includes `tests/db/` alongside
  `tests/unit/`. The script lives under `tests/`, so the
  gate's red run carries it into main's code too, and red proof stays strong.
  Locally, `supabase start` reuses a running stack.
- **Database tests:** Vitest, in `tests/db/`, connecting as `app` and as
  `postgres`. They cover:
  - row-level security;
  - every function: limits, the daily split, expiry, tries, and the 400 days;
  - tries made at the same time, sent on separate connections at once;
  - two devices verifying the first code at once;
  - a failed resend after 3 wrong tries, which keeps 2 tries left;
  - a try with no `codes` row, which never reaches Auth;
  - that every refusal leaves the stored state unchanged except the network counter;
  - that a silent refusal stores no address and creates no Auth user;
  - that pruning spares a user whose code is recent.

  Time is moved by changing timestamps in the rows, not by waiting.
- **End-to-end tests:** Playwright, phone viewport, one at a time
  (`workers: 1`), since they share one database.
  - Each test uses its own email address and its own `X-Real-IP`, and empties
    `code_events` before it starts.
  - Codes are read from the email catcher's API.
  - Each page also gets an automated accessibility check with
    `@axe-core/playwright`.
- **Unit tests, with Auth answering errors:** "Email can't be sent", "Another code
  can't be sent" and "Code can't be checked" are tested on the server actions with a
  fake Auth. So are the 1.5-second minimum and the missing `LIMITS_KEY`. Making real
  Auth fail on demand would need a second Supabase setup.
- **Naming:** every scenario's test carries its id.
- **The scaffold's home page test:** it keeps passing unchanged, because the home
  page's heading stays "Amigo invisible". No test is removed.

## Verification

Run the app against local Supabase, sign in with a code read from the email
catcher, and check:
- signing out on one of two browser profiles;
- every error state, by moving time in the database;
- the email as the catcher shows it.

Screenshots of each prototype state are compared with the prototype at phone and
desktop sizes. A manual pass with VoiceOver covers the email step, the code step
and the dialog.

## Risks / Trade-offs

- **Auth behaves differently than expected for admin-created users:** it might send
  a confirmation instead of a sign-in code, or `/verify` might need another type. It
  might also keep data the design doesn't clean (one-time tokens, audit log). → The
  first task checks all of this against local Auth before anything is built on it.
- **Auth might not allow some of what the design relies on:**
  - The subject might not be able to include the code. → The fallback is the subject
    "Tu código para entrar", with the code only in the body. Code email content
    changes to match, which needs a new approval.
  - `postgres` might not be allowed to delete from the `auth` schema. → The fallback
    is pruning through the admin API, and leaving the audit log to Supabase's own
    retention. The proposal's privacy statement changes to match, which needs a new
    approval.

  Task 1.1 checks both.
- **Shared network addresses:** families on one Wi-Fi, or carrier NAT in Argentina,
  share a network address. → 10 code requests an hour is plenty for a family. The
  numbers are constants in one migration, easy to change.
- **Someone floods the app with new emails:** → They use up only the 20 codes a day
  for new emails. Existing accounts always have at least 10 left.
  - New users that day see the code step, but no email arrives. The code step's hint
    says to ask for another code later.
  - This keeps every answer the same, so nobody can find out which emails have
    accounts (decided by the maintainer, 2026-12-14).
- **The minimum response time adds 1.5 seconds** to every code request and check.
  → Acceptable for a step people do rarely, given remembered devices.
- **Someone floods the app with known emails:** they need 2 or more network
  addresses and the emails of existing accounts. → It would block sign-ins for the
  rest of that day. Accepted: remembered devices mean most people don't need a code.
- **Auth's per-address limits in production:** they count our server's address,
  for everyone. → The deployment chore raises them above the app's limits. This is
  recorded there.
- **Local SMTP sender name:** if local Auth can't send through the catcher with our
  sender name, "Code email content" can't be tested locally. → The first task checks
  it. If it fails, that scenario becomes a manual check on the first deployment,
  and the design is re-approved.
- **Never-verified emails linger in idle months:** pruning runs only on code
  requests. → Acceptable until the daily job exists, which will run it every day.
- **A stolen cookie works for up to 400 days:** the device session's secret never
  rotates. → Signing out everywhere ends it. It is `HttpOnly`, so scripts can't read
  it.
- **Templates have one language:** Supabase's code template is per project. → C12
  will branch inside the template on the account's language, kept in the Auth
  user's metadata.

## Migration Plan

Local only. The migration is applied by `supabase db reset`, in tests and CI. The
deployment chore will:
- create the hosted project;
- set `app`'s password, the Auth limits, the SMTP and `LIMITS_KEY`;
- push the migrations;
- measure the speed target.

Rolling back is reverting the change, since no deployed data exists yet.
