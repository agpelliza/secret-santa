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
- Deployment, the production domain and the production Supabase settings: a later chore.
- Personal links and their device sessions (C3), though the sessions table is
  shaped to take them.
- Account profile, name and deleting an account (C10).
- English (C12), and installing the app (C13).
- The daily job.

## Decisions

### Supabase Auth over HTTP, without its client library

The server calls four Auth endpoints with `fetch`:
- create the user with the admin API (`POST /auth/v1/admin/users`, with
  `email_confirm: true` so Auth sends a sign-in code rather than a sign-up
  confirmation);
- send the code (`POST /auth/v1/otp` with `create_user: false`);
- check it (`POST /auth/v1/verify` with `type: "email"`);
- end the session Auth creates (`POST /auth/v1/logout`).

Auth's session is ended at once: the app's device session replaces it, and nothing
of Auth's reaches the browser.
- *Why:* `@supabase/supabase-js` brings several packages and browser-oriented
  session handling we would have to turn off. Four calls are easy to read, test and
  keep up to date.
- *Alternative:* supabase-js with persistence off. More code to update for years,
  for no gain.

The Auth user is created the first time an email asks for a code. The app's own
`accounts` row is created only when a code is first verified, so an Auth user
without an account means "never verified". Each code request deletes up to 20 such
Auth users that are more than a day old. This keeps mistyped addresses from piling
up, without waiting for the daily job.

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
| `accounts` | Auth user id, email (lower case), created | RLS: own row only |
| `sessions` | id, SHA-256 of the secret, account, created, last used | the definer functions below; RLS lets an account delete its own rows |
| `codes` | keyed hash of the email, when the latest code was sent, wrong tries | definer functions only |
| `code_events` | kind (sent, refused, wrong), keyed hash of the email and of the network address, time | definer functions only |

The functions run as their owner (`security definer`) with a fixed `search_path`,
and `app` may only execute them:
- **`begin_code(email_key, network_key)`** checks the limits in the order the spec
  lists them, under a transaction-level advisory lock, so two requests can't both
  take the 30th daily email. It records the send and returns `ok` or the reason. It
  also deletes `code_events` older than 24 hours.
- **`undo_code(...)`** removes that record when Auth fails to send, so a failure
  doesn't use up anyone's limits.
- **`check_code(email_key, network_key)`** returns `expired`, `used_up`,
  `network` or `ok` before the app asks Auth. Supabase answers "expired" and
  "wrong" with the same error, so the app keeps its own clock, from `codes.sent_at`.
- **`wrong_code(...)`** counts a wrong try and returns the tries left.
- **`start_session(account_id, secret_hash)`** creates a session.
- **`session_account(secret_hash)`** returns the account if the session was used in
  the last 400 days. It deletes the session otherwise, and moves `last_used` on
  when it is more than an hour old.

Keyed hashes are HMAC-SHA256 with a server secret `LIMITS_KEY`. A leaked table
then gives away neither emails nor addresses.

### Device sessions

- **The secret:** 32 random bytes from `crypto.randomBytes`. The cookie is
  `__Host-session`: `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, with a
  `Max-Age` of 400 days.
- **Renewal:** Next.js's request proxy (`src/proxy.ts`) sets the same cookie
  again, with a fresh `Max-Age`, on every page request that carries it. It doesn't
  touch the database. `session_account` judges whether the session is still valid
  and records the visit.
- **Signing out:**
  - "Cerrar sesión" deletes this session's row and the cookie.
  - "Cerrar sesión en todos los dispositivos" deletes every row of the account
    (allowed by RLS), and the cookie.
- Chromium treats `http://localhost` as secure, so the same cookie works in tests.

### The sign-in flow

- **Pages:** `/` (home), `/sign-in` (email step, then code step), `/games`,
  `/account`.
- **Server actions and forms:** server actions behind plain `<form>`s, so the
  pages work before JavaScript loads. Next.js checks the request's origin on
  server actions. Errors come back through `useActionState`.
- **Between the two steps:** the email is kept in a short-lived cookie,
  `sign-in-email` (`HttpOnly`, 15 minutes), not in the address bar. Personal data
  never goes in URLs.
- **Signed-in pages:** they read the session on the server, and send a device that
  isn't signed in to `/sign-in`. They are dynamic and sent with
  `Cache-Control: private, no-store`.
- **Email validation:** a deliberately simple check (something@something.something,
  at most 254 characters). Auth decides the rest.

### Network address

On Vercel, `x-real-ip` is set by the platform and can be trusted. The app reads it
only when `TRUST_PROXY_HEADERS=1`, which is set on Vercel and in tests. Without it,
every request shares one key, which is safe: it only makes limits stricter.

### Code email

`supabase/templates/code.html` is in Spanish:
- the subject is "Tu código para entrar: {{ .Token }}";
- the body has the code, says it expires in 10 minutes, and says it can be ignored
  if not asked for;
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
  `supabase start` (without Studio, Storage, Realtime, Edge Functions and
  analytics) and `supabase db reset`. Then `npm run db:env` writes `.env.local`
  from `supabase status`. Locally, `supabase start` reuses a running stack.
- **Database tests:** Vitest, in `tests/db/`, connecting as `app` and as
  `postgres`. They cover row-level security and every function: limits, expiry,
  tries, and the 400 days. Time is moved by changing timestamps in the rows, not
  by waiting.
- **End-to-end tests:** Playwright, phone viewport, one at a time
  (`workers: 1`), since they share one database.
  - Each test uses its own email address and its own `X-Real-IP`, and empties
    `code_events` before it starts.
  - Codes are read from the email catcher's API.
  - Each page also gets an automated accessibility check with
    `@axe-core/playwright`.
- **"Email can't be sent":** a unit test of the send action, with Auth answering
  500. Making real Auth fail on demand would need a second Supabase setup.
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

- **Auth behaves differently than expected for admin-created users:** it might
  send a confirmation instead of a sign-in code, or `/verify` might need another
  type. → The first task checks these calls against local Auth before anything is
  built on them.
- **Shared network addresses:** families on one Wi-Fi, or carrier NAT in Argentina,
  share a network address. → 30 an hour is generous for a family. The numbers are
  constants in one migration, easy to change.
- **The daily cap of 30 is reached in December:** organizers would wait. →
  Remembered devices mean few people need codes. Sign-ins are counted, so the next
  season can tune the cap.
- **Auth's per-address limits in production:** they count our server's address,
  for everyone. → The deployment chore raises them above the app's limits. This is
  recorded there.
- **Local SMTP sender name:** if local Auth can't send through the catcher with our
  sender name, "Code email content" can't be tested locally. → The first task checks
  it. If it fails, that scenario becomes a manual check on the first deployment,
  and the design is re-approved.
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
- push the migrations.

Rolling back is reverting the change, since no deployed data exists yet.
