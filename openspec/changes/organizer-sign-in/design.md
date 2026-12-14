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
  - a 4xx answer whose error code says the code is invalid or expired
    (`otp_expired`) is a wrong try;
  - any other answer that isn't success, or no answer within 10 seconds, is "can't be
    checked", and the try is given back.
- **When sending a code:**
  - an answer that isn't success is "can't be sent", and nothing is counted;
  - no answer within 10 seconds means the app can't tell whether it was sent, so it
    counts the code as sent. Task 1.1 checks that a failed send leaves the earlier
    code valid in real Auth. If it doesn't, the scenarios change, which needs a new
    approval.

- *Why:* `@supabase/supabase-js` brings several packages and browser-oriented
  session handling we would have to turn off. A few calls are easy to read, test and
  keep up to date.
- *Alternative:* supabase-js with persistence off. More code to update for years,
  for no gain.

### Order of a code request

1. The address is trimmed, lower-cased and checked.
2. `has_account(email)` says whether it has an account.
3. `begin_code` checks every limit, in the spec's order. It answers `refused`, with
   the limit, or `ok`.
   - **On `refused`,** nothing about the email is stored; only the network address's
     keyed hash is counted.
   - **On `ok`,** the request is recorded as pending, with the email's keyed hash.
4. On `ok`, the app finds the Auth user (through `auth_user_id(email)`), or creates
   one, and records its id on the pending request. Then Auth sends the code.
5. If Auth sends it, or doesn't answer in time, `code_sent` replaces the email's
   `codes` row: a fresh `sent_at`, 0 tries used, and the Auth user id.
6. If Auth answers with a failure, `undo_code` deletes the pending record, and a user
   created in step 4 is deleted. The earlier `codes` row was never touched, so an
   earlier code keeps its tries and expiry, and a failure uses up no limit.

Steps 2–6 are the same for the first code and for "Mandame otro código".

Accepted (2026-12-14): an email with no account is told apart from an existing one
when the new emails' share is used up, and its request takes one Auth call longer.
Making both identical brought more complexity, and new findings, than the secret is
worth: knowing someone has an account on a gift-exchange app reveals little.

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
| `codes` | keyed hash of the email, Auth user id, when the latest code was sent, tries used | definer functions only |
| `code_events` | kind (refused, pending, sent, failed check), keyed hash of the network address, keyed hash of the email (never on refusals), Auth user id (on pending), whether the email had an account, time | definer functions only |

The functions run as their owner (`security definer`) with a fixed `search_path`,
and `app` may only execute them:
- **`has_account(email)`** and **`auth_user_id(email)`** read `accounts` and
  `auth.users`, and return only a boolean or an id.
- **`begin_code(email_key, network_key, has_account)`** checks the limits under
  transaction-level advisory locks:
  - one for the network address and email;
  - one global lock for the daily counts, so two requests can't both take the last
    email.

  Pending and completed sends both count toward the limits.
- **`code_sent(email_key)`** marks the pending request as sent, and replaces the
  `codes` row as step 5 says.
- **`undo_code(...)`** deletes the pending request only.
- **`sign_in(user_id, email)`** creates the account if there is none and returns its
  id:
  - `accounts` is unique on the Auth user id and on the email;
  - it inserts `on conflict do nothing`, then selects;
  - so two devices verifying the first code at once get the same account.
- **`take_try(email_key, network_key)`** runs before the app asks Auth. It locks the
  email's `codes` row (`SELECT ... FOR UPDATE`), and returns one of:
  - `network`: too many failed checks from the address. Nothing is counted.
  - `none` (no row), `expired` or `used_up`. Each records a failed check for the
    network, and Auth isn't called. `none` is answered with "Pasó mucho tiempo",
    since the code step is over.
  - `ok`. The same statement adds the try and records a failed check for the network.

  So tries are spent as they are made, and parallel tries queue on the row lock.
  Supabase answers "expired" and "wrong" with the same error, so expiry comes from
  the app's own clock, `codes.sent_at`.
- **`code_right(email_key, network_key)`**, after Auth accepts, deletes the `codes`
  row and that failed check.
- **`give_back_try(...)`**, when Auth can't be checked, undoes the try and the failed
  check.
- **`code_step(email_key)`** returns when the latest code was sent, so the server can
  judge the 15-minute code step.
- **`prune_unverified(except_user)`** deletes up to 20 Auth users from `auth.users`
  that were created more than an hour ago, and have no account, no pending request
  and no code sent in the last 24 hours. It never deletes the
  user being signed in. It also deletes Auth audit log entries older than 24 hours.
  It is owned by `postgres`, which may delete from the `auth` schema.
- **`start_session(account_id, secret_hash)`** creates a session, and deletes every
  session unused for more than 400 days.
- **`session_account(secret_hash)`** returns the account if the session was used in
  the last 400 days, and deletes it otherwise. It moves `last_used` on when that is
  more than an hour old.

Every function that touches `codes`, `code_events` or `sessions` first deletes that
table's expired rows: older than 24 hours, or sessions unused for 400 days. While
nobody uses the app, old rows wait for the next request. The daily job will do this
every day once it exists, and the proposal says so.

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
  `HttpOnly`, `Secure`, `SameSite=Lax`, 15 minutes. It is set again with each code
  sent, and deleted on signing in and on both sign-outs.
  - A request for `/sign-in` with that cookie shows the code step while
    `code_step` says the latest code was sent less than 15 minutes ago. Otherwise it
    shows the email step, with "Pasó mucho tiempo" if the person was acting on the
    code step.
  - So the server, not the cookie's expiry, judges the 15 minutes, and tests move
    that time in the database like any other. It is not in the address bar,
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
- **Pending buttons:** each form's button uses `useFormStatus`. While its request is
  running it is disabled, sets `aria-busy`, and changes its label:
  - "Mandando…" when asking for a code or another one;
  - "Revisando…" when checking a code;
  - "Cerrando sesión…" when signing out.

  Server actions also ignore a second identical submit that arrives while the first
  holds the email's row lock.
- **Failures on the app's side:** every action catches database errors and unknown
  exceptions, and answers with the spec's "Algo salió mal" messages.
  - Before Auth is called, nothing was counted, because the work runs in one
    transaction that rolls back.
  - After Auth accepted a code, the app deletes the `codes` row and logs Auth's
    session out, then shows "Pedí un código nuevo".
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
  `tests/unit/`.
- **`harness test` and the local database:** `harness test` resets the local database
  in each run, and its last run uses main's code, so afterwards the local database
  has main's schema. `npm run db:reset` brings the branch's back. CLAUDE.md's command
  table will say so. The script lives under `tests/`, so the
  gate's red run carries it into main's code too, and red proof stays strong.
  Locally, `supabase start` reuses a running stack.
- **Database tests:** Vitest, in `tests/db/`, connecting as `app` and as
  `postgres`. They cover:
  - row-level security;
  - every function: limits, the daily split, expiry, tries, and the 400 days;
  - tries made at the same time, sent on separate connections at once;
  - two devices verifying the first code at once;
  - a failed resend after 3 wrong tries, which keeps 2 tries left;
  - a try with no `codes` row, which never reaches Auth but counts for the network;
  - that every refusal leaves the stored state unchanged except the network counter;
  - that pruning spares a user whose code is recent, and one created a moment ago by
    a request still in flight.

  Each test carries the id of the scenario it proves.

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
  fake Auth. So are a send that times out, a database failure, a failure after the
  code was accepted, and the missing `LIMITS_KEY`. Making real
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
  for new emails. Existing accounts always have at least 10 left. New users are told
  to try later that day.
- **Telling accounts apart:** when the new emails' share is used up, the answer shows
  whether an email has an account. Request times differ by one Auth call. →
  Accepted by the maintainer (2026-12-14), as above.
- **Locking a known person out:** someone who knows an email can ask for its 5 codes
  an hour, or use up a live code's tries. → Every failed check counts toward the
  network's 30 an hour, so they need several addresses. Remembered devices mean the
  person rarely needs a code at all. Accepted by the maintainer (2026-12-14); revisit
  if it happens.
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
