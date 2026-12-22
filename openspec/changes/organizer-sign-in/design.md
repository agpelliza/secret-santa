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

**Checked against local Supabase on 2026-12-14** (branch `spike/auth-checks`, never
merged; results in `records/organizer-sign-in.yaml`):
- **Codes:**
  - a user created through the admin API with `email_confirm: true` gets a 6-digit
    code from `/otp`, and `/verify` with type `email` accepts it;
  - a new code cancels the earlier one;
  - a used code can't be reused;
  - a wrong code leaves the right one working.
- **Errors and failures:**
  - wrong and expired codes both answer 403 `otp_expired`;
  - a send that fails (SMTP unreachable) answers 500 `unexpected_failure` and leaves
    the earlier code valid;
  - `/otp` for an email with no user answers 422 `otp_disabled`.
- **The email:**
  - through custom SMTP to the email catcher, it arrives from "Amigo invisible";
  - the subject can carry the code ("Tu código para entrar: 912099");
  - the template has no link.
- **Data API off:** `/rest/v1` answers 503 while `/auth/v1` keeps working.
- **What Auth keeps:**
  - after `/logout`, Auth keeps no sessions, refresh tokens or one-time tokens for
    the user, only its identity row;
  - `postgres` is not a superuser, but may delete from `auth.users` (its identity
    goes with it), from `auth.audit_log_entries`, and from `auth.sessions` (its
    refresh tokens go with it; checked 2026-12-16).
- **Timings:** create 125 ms, send 16 ms and check 7 ms locally.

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
- The session Auth creates on success is deleted in the database, in the sign-in
  transaction (`end_auth_sessions`), so it can't outlive a failed HTTP call.

The app's device session replaces Auth's, so nothing of Auth's reaches the browser.

How Auth's answers are read:
- **When checking a code** (failing closed, so a change in Auth can't lift the
  limits):
  - no answer within 10 seconds, a network error, a 5xx or a 429 is "can't be
    checked", and the try is given back;
  - any other answer that isn't success is a wrong try. `otp_expired` is the
    expected one; any other is also logged, so a change in Auth shows up.
- **When creating the Auth user** (only for an email with none):
  - 400 `validation_failed` (checked: Auth rejects addresses such as
    `ana@ejemplo..com`) means the address is invalid: `undo_code`, and the
    incomplete-email message;
  - any other failure: `undo_code`, and "can't be sent";
  - no answer within 10 seconds: the same. A user Auth may have created anyway is
    left for `prune_unverified`.
- **When sending a code:**
  - an answer that isn't success is "can't be sent", and nothing is counted;
  - no answer within 10 seconds means the app can't tell whether it was sent, so it
    counts the code as sent.

  A failed send leaves the earlier code valid, as checked above.

- *Why:* `@supabase/supabase-js` brings several packages and browser-oriented
  session handling we would have to turn off. A few calls are easy to read, test and
  keep up to date.
- *Alternative:* supabase-js with persistence off. More code to update for years,
  for no gain.

### Order of a code request

No database transaction or lock is ever held while Auth is called. Each request runs
in short transactions around the Auth calls:

1. The address is trimmed, lower-cased and checked. For "Mandame otro código",
   `code_step` must also say the latest code is under 15 minutes old; if not, the app
   shows "Pasó mucho tiempo" and stops.
2. **First transaction:** `has_account`, then `begin_code`, which checks every limit
   in the spec's order and answers `refused`, with the limit, or `ok`.
   - **On `refused`:** only the network address's keyed hash is counted. Nothing
     about the email is stored, and nothing else runs.
   - **On `ok`:** the request is recorded as pending, with the email's keyed hash.
     The email's `codes` row is marked *replacing* (created, with no `sent_at`, if
     there was none), so no code for the email signs in until the send is settled.
     A row already marked by an earlier request that never settled is reset to no
     code first, since nobody knows which code is live. Then `prune_unverified`
     runs.

   It commits, releasing its advisory locks.
3. On `ok`, the app finds the Auth user (through `auth_user_id(email)`), or creates
   one as read above, and records its id on the pending request in its own short
   transaction. Then Auth sends the code. If finding or recording the id fails, the
   app handles it as a failure before Auth sends (step 5).
4. **Second transaction**, depending on Auth's answer:
   - **Sent:** `code_sent` gives the email's `codes` row a fresh `sent_at`, 0 tries
     used and the Auth user id, clears the mark, and marks the request sent.
   - **No answer in time:** the same, except the tries used carry over from the
     earlier code if it was still live (under 10 minutes, tries left). Auth may hold
     either code; Auth still expires the earlier one at its own 10 minutes.
   - **Failed:** `undo_code` deletes the pending request and clears the mark,
     deleting the row if it had no earlier code. Its `sent_at` and tries were never
     changed, so an earlier code keeps its tries and expiry, and nothing is counted.
     A user created in step 3 is deleted through the admin API.
5. **If the app itself fails:**
   - **In the first transaction:** it rolls back, so nothing is counted and the
     earlier code is as it was.
   - **After it committed, before Auth sends:** the app calls `undo_code` as for a
     failed send. If that also fails, the pending request stays and counts toward
     the limits, and the row stays marked, so no code signs in until a new one is
     sent. A user created in step 3 is left for `prune_unverified`.
   - **After Auth sent the code** (the second transaction fails): the same. The
     request counts, and the marked row means neither the emailed code nor the
     earlier one signs in.
   - The app shows "Algo salió mal" in each case, on the step it was asked from,
     and the sign-in cookie is left as it was.
   - **Left pending:** a pending request counts toward every limit's window like a
     sent one. After 2 minutes it no longer protects its Auth user from
     `prune_unverified`; that is all the 2 minutes change.

A code check works the same way:
1. **First transaction:** `take_try`, which counts the try and commits.
2. Auth checks the code, with no transaction or lock held.
3. **Second transaction**, depending on Auth's answer:
   - **Accepted:** `code_right`, `sign_in`, `start_session` and `end_auth_sessions`;
   - **Rejected:** nothing more to do;
   - **Can't be checked:** `give_back_try`.

   If `take_try` itself fails, nothing was counted and the code keeps working. If
   `give_back_try` fails, the try stays counted, as the spec says. Either way the
   app shows "Algo salió mal. Probá de nuevo en unos minutos."

   If this transaction fails after Auth accepted the code, the try stays counted.
   The app then marks the code used up and ends Auth's session, each in a fresh
   statement (best effort), and shows "Pedí un código nuevo". The code step stays
   open, so "Mandame otro código" works.

Parallel tries queue on `take_try`'s row lock for milliseconds only, and each is
counted before its Auth call, so at most 5 ever reach Auth.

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
| `codes` | keyed hash of the email, Auth user id, when the latest code was sent, tries used, whether a send is unsettled (*replacing*), SHA-256 of the asking device's sign-in value | definer functions only |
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

  Pending and completed sends both count toward the limits. Its locks last only for
  its own short transaction.
- **`code_sent(email_key, timed_out)`** marks the pending request as sent, and
  settles the `codes` row as step 4 says.
- **`undo_code(...)`** deletes the pending request and settles the row back, as
  step 4 says.
- **`sign_in(user_id, email)`** creates the account if there is none and returns its
  id:
  - `accounts` is unique on the Auth user id and on the email;
  - it inserts `on conflict do nothing`, then selects;
  - so two devices verifying the first code at once get the same account.
- **`take_try(email_key, network_key, device_hash)`** runs before the app asks Auth.
  It locks the email's `codes` row (`SELECT ... FOR UPDATE`), and returns one of:
  - `network`: too many failed checks from the address. Nothing is counted.
  - `other_device`: the row's device hash differs. It records a failed check for the
    network but no try, Auth isn't called, and the app answers "Pasó mucho tiempo",
    the same as `none`.
  - `none` (no row), `expired` (also when the row is marked *replacing*) or
    `used_up`. Each records a failed check for the network, and Auth isn't
    called. `none` is answered with "Pasó mucho tiempo",
    since the code step is over.
  - `ok`. The same statement adds the try and records a failed check for the network.

  So tries are spent as they are made, and parallel tries queue on the row lock.
  Supabase answers "expired" and "wrong" with the same error, so expiry comes from
  the app's own clock, `codes.sent_at`.
- **`code_right(email_key, network_key)`**, after Auth accepts, deletes the `codes`
  row and that failed check.
- **`give_back_try(email_key, check_id)`**, when Auth can't be checked, undoes the
  try and the failed check. The try goes back only to the code it was taken from: a
  newer code sent meanwhile keeps its own tries. `code_used_up(email_key, check_id)`
  works the same way.
- **`end_auth_sessions(user_id)`** deletes Auth's sessions for the user, with their
  refresh tokens: the app keeps none of Auth's.
- **`code_step(email_key, device_hash)`** returns when the latest code was sent, if
  this device asked for it, so the server can judge the 15-minute code step.
  `code_sent` stores the device hash with each code.
- **`prune_unverified(except_user)`** deletes up to 20 Auth users from `auth.users`
  that were created more than an hour ago, and have no account, no pending request
  and no code sent in the last 24 hours, and no request pending for under 2
  minutes. It never deletes the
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

**Secrets:** `SUPABASE_SECRET_KEY` (for Auth's admin calls), `DATABASE_URL` (with
`app`'s password) and `LIMITS_KEY`.
- They are read only by server code, in one module under `src/server/`. They never
  get a `NEXT_PUBLIC_` name, so Next.js never puts them in browser code.
- Locally and in CI, `tests/support/env.mjs` writes them. In production they are set
  in Vercel by the deployment chore.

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
  - "Cerrar sesión" deletes this session's row, then the cookie.
  - "Cerrar sesión en todos los dispositivos" deletes every row of the account
    (allowed by RLS), then the cookie.
  - The cookie is deleted only after the rows are. If deleting them fails, the
    cookie stays and My account shows "Algo salió mal", so the device never looks
    signed out while a session still works.
- Chromium treats `http://localhost` as secure, so the same cookie works in tests.

### The sign-in flow and redirects

- **Pages:** `/` (home), `/sign-in` (email step, then code step), `/games`,
  `/account`, and the not-found and error pages.
- **Headings:** each page has one `h1`, the heading the specs name. The header's
  title is not a heading.
- **Server actions and forms:** server actions behind plain `<form>`s, so the
  pages work before JavaScript loads. Next.js checks the request's origin on
  server actions. Errors come back through `useActionState`. Plural messages use
  ICU plurals ("Te queda 1 intento." / "Te quedan {n} intentos.").
- **Between the two steps:** a cookie `__Host-sign-in` (`HttpOnly`, `Secure`,
  `SameSite=Lax`, 1 hour) holds the email, which step to show, and a random 32-byte
  sign-in value, fresh with each code sent. It outlives the 15 minutes, so the
  server, not the browser, ends the code step.
  - **Integrity:** the cookie isn't signed; it doesn't need to be. The `codes` row
    keeps the SHA-256 of the value, and `take_try` and `code_step` compare it. A
    cookie edited to someone else's email lacks their value, so every answer is
    "Pasó mucho tiempo", whether or not that email asked for a code: no try is
    spent, no Auth call is made, and nothing about the email's activity shows.
    Each such attempt still counts toward the network's 30 failed checks. The email is
  never in the address bar, so personal data never goes in URLs.
  - It is set to the code step with each code sent, set to the email step by "Usar
    otro email" and by the header's back button (both server actions), and deleted
    on signing in and on both sign-outs.
  - A request for `/sign-in` shows the code step only when the cookie says so and
    `code_step` says the latest code is under 15 minutes old. Otherwise it shows the
    email step, filled in from the cookie if there is one.
  - Typing a code or asking for another more than 15 minutes on shows the email step
    with "Pasó mucho tiempo", filled in.
  - Either action arriving without the cookie (it expired after its hour, or the
    person cleared it) shows the empty email step with "Pasó mucho tiempo". The
    test for `code-step-after-15-minutes` covers both, deleting the cookie in
    Playwright for the second.
  - So the server, not the cookie's expiry, judges the 15 minutes, and tests move
    that time in the database like any other.
- **Codes as typed:** spaces anywhere are removed before the 6-digit check.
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

  Once the page has loaded, a disabled button can't be pressed again, so a double
  tap sends one request. Before that, the plain form can send twice, and each
  request counts like any other, so nothing gets past the limits.
- **Failures on the app's side:** every action catches database errors and unknown
  exceptions, and answers with the spec's "Algo salió mal" messages, following the
  transaction steps above.
- **Error pages:** `src/app/not-found.tsx` and `src/app/error.tsx` (plus
  `global-error.tsx`), in Spanish from the messages, replace Next.js's English ones.
  `error.tsx` shows "Algo salió mal" with "Reintentar", which calls the error
  boundary's `retry()`: in Next.js 16.5 it fetches the page again, while `reset()`
  would only re-render it. My games and My account let a database failure reach it.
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
same on the hosted project, where every call comes from one server address.

The app's limits hold only for calls that go through the app, so the hosted project
also keeps Auth from being used directly:
- **No public key:** no publishable or legacy anon key is distributed. None is set in
  Vercel or put in browser code, and the legacy keys are turned off. The app uses
  only the secret key, on the server.
- **A deployment check:** `POST /auth/v1/otp`, and Auth's other endpoints that send
  email (`/recover`, `/magiclink`, `/resend`), answer 401 without a key, so nobody can
  have Auth send an email around the app's limits and its daily email budget.
- **`/auth/v1/verify` stays open:** Supabase's gateway serves it without a key, for
  email links. A code guessed there gives only an Auth session, which the app never
  accepts. The harm is using up someone's live code (see Risks).

### Messages and look

- **Text:** every visible string goes in `messages/es-AR.json`. The name "Amigo
  invisible" appears only there, in the email template, and in the SMTP sender
  name (`supabase/config.jsonc` locally; the hosted project's SMTP settings, set by
  the deployment chore).
- **Tokens:** the prototype's become CSS custom properties in `globals.css`.
- **Components:** the few components the prototype lists, as plain React and CSS,
  with no UI library.

### Tests

- **Starting Supabase:** `harness.yaml`'s `tests.setup` and the CI workflow run
  `npx supabase start` (without Studio, Storage, Realtime, Edge Functions and
  analytics) and `npx supabase db reset`. Then `node tests/support/env.mjs` writes
  `.env.local` from `supabase status` (`DATABASE_URL`, `SUPABASE_URL`,
  `SUPABASE_SECRET_KEY`), with a fresh `LIMITS_KEY` and `TRUST_PROXY_HEADERS=1`. `vitest.config.ts` includes `tests/db/` alongside
  `tests/unit/`.
- **`harness test` and the local database:** the env script lives under `tests/`, so
  the gate's red run carries it into main's code too.
- **Weak red proof for this change:** the red run uses main's package scripts and test
  configs, and main has only the scaffold's. There, `vitest.config.ts` includes only
  `tests/unit`, the branch's unit tests fail to load, and `npm test` (`test:unit &&
  test:e2e`) stops before the end-to-end tests. So no scenario test runs on main's
  code, and `harness test` reports weak red proof for every scenario. The maintainer
  accepted this for this change (2026-12-15). Test-first is shown instead by each
  scenario's test failing before its code, and by mutation checks (a line broken on
  purpose, the test seen failing, the line restored), listed in the record. Once this
  change is on main, later changes can get strong red proof.
  Locally, `supabase start` reuses a running stack, and a running stack keeps the
  Auth settings it started with. So `tests/support/env.mjs` checks the running
  Auth's settings (the raised `email_sent` limit) and, if they differ from
  `supabase/config.jsonc`, stops with "Supabase is running with old settings: run
  npm run db:stop". `harness test` resets the local
  database in each run, and its last run uses main's code, so afterwards the local
  database has main's schema. `npm run db:reset` brings the branch's back, and
  CLAUDE.md's command table says so.
- **Database tests:** Vitest, in `tests/db/`, connecting as `app` and as
  `postgres`. They cover:
  - row-level security;
  - every function: limits, the daily split, expiry, tries, and the 400 days;
  - tries made at the same time, sent on separate connections at once;
  - two devices verifying the first code at once;
  - a failed resend after 3 wrong tries, which keeps 2 tries left;
  - a try with no `codes` row, which never reaches Auth but counts for the network;
  - a resend whose second transaction fails, run against the real functions: neither
    the earlier code nor the new one gets past `take_try`, and the request counts;
  - a resend that times out after 3 wrong tries, which leaves 2;
  - an undo that fails after `begin_code` committed, which leaves the row marked;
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
  - **A failing database for one test:** as `postgres`, the test revokes `app`'s
    right to execute `session_account`, and grants it back in a `finally` block and
    in a global teardown, so a crashed test can't leave it broken. The test then
    restores it, taps "Reintentar", and checks that My games renders.
  - Each page also gets an automated accessibility check with
    `@axe-core/playwright`, using the rule tags `wcag2a`, `wcag2aa`, `wcag21a`,
    `wcag21aa`, `wcag22aa` and `best-practice`.
- **Unit tests, with Auth answering errors:** "Email can't be sent", "Another code
  can't be sent" and "Code can't be checked" are tested on the server actions with a
  fake Auth. So are a send that times out, a database failure before and after the
  send, a failure after the code was accepted, and the missing `LIMITS_KEY`. Making real
  Auth fail on demand would need a second Supabase setup.
- **Naming:** every scenario's test carries its id.
- **The scaffold's home page test:** it keeps passing unchanged, because the home
  page's heading stays "Amigo invisible". No test is removed.

## Verification

Run the app against local Supabase, sign in with a code read from the email
catcher, and check by hand:
- signing out;
- the common error states: incomplete email, too few digits, wrong code, asking
  again too soon, page not found;
- the email as the catcher shows it.

The end-to-end tests cover the other error states, by moving time in the database,
and signing out on one of two devices. They drive the real app in a browser.

The main screens are compared with the prototype at phone and desktop sizes. The
manual VoiceOver pass (email step, code step and the dialog) is deferred until
after the MVP (T12 in docs/technical-design.md). Until then, the axe checks on
every page and on the dialog are the only accessibility evidence.

## Risks / Trade-offs

- **Shared network addresses:**
  - **A family on one Wi-Fi:** 20 code requests an hour is plenty.
  - **Carrier NAT:** strangers share one IPv4 address. One person's 30 failed codes,
    or 20 code requests, then block code requests and checks for everyone on that
    address for up to an hour.
  - → Mobile carriers in Argentina increasingly use IPv6, where each subscriber gets
    their own /64. Remembered devices mean few people need a code. The numbers are
    constants in one migration, easy to change.
  - Approving this change accepts the risk. Revisit it if it happens.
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
  addresses and the emails of a few existing accounts. → It blocks sign-ins that need
  a code for the rest of that day. Accepted for now (2026-12-14, confirmed
  2026-12-15): remembered devices mean most people don't need a code. The maintainer
  wants a fix by design later; a cap per account would only raise the number of
  emails needed (technical design, T10).
- **Calling Auth directly:** `/auth/v1/verify` is open without a key, outside the
  app's limits, and Auth's own per-address limits are raised for the app's server. →
  A guessed code gives only an Auth session, which the app never accepts, so the harm
  is using up someone's live code. With no public key, Auth can't be asked to send
  codes directly. Accepted for now (2026-12-15); the maintainer wants a fix by design
  later (technical design, T11).
- **Auth's per-address limits in production:** they count our server's address,
  for everyone. → The deployment chore raises them above the app's limits. This is
  recorded there.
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
- set the secrets: `app`'s password (in `DATABASE_URL`), `SUPABASE_SECRET_KEY` and
  `LIMITS_KEY`;
- set the Auth limits and the SMTP;
- turn off the legacy keys, distribute no publishable key, and check that
  `POST /auth/v1/otp`, `/recover`, `/magiclink` and `/resend` without a key answer 401;
- push the migrations;
- measure the speed target.

Rolling back is reverting the change, since no deployed data exists yet.
