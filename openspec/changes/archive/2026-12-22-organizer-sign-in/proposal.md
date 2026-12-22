## Why

Every organizer needs an account, and the next changes depend on one: creating a
game (C2) needs a signed-in organizer. This change lets someone sign in with an
email and a 6-digit code, keeps them signed in on that device, and gives them a
place to land, My games. It is the first change built on the scaffold, so it also
settles how the app reaches Supabase, keeps device sessions, and runs its tests
against a real local Supabase.

## What Changes

- A public home page with the app's name, what it does, and "Ingresar".
- Signing in: type an email, receive a 6-digit code by email, type the code. The
  first verified code for an email creates its account. No passwords, no sign-in
  links in emails.
- Limits that stop guessing and email abuse:
  - 5 tries per code, counted as they're made;
  - codes valid for 10 minutes;
  - a wait between codes for one email;
  - hourly limits per email and per network address (an IPv4 address or an IPv6
    /64 block).
- A daily budget for code emails, since the free email plan allows about 100 a day
  and game emails need the rest:
  - at most 30 a day across the app;
  - at most 20 of those to emails with no account yet, so someone flooding the app
    with new emails can block new sign-ups for a day, but not existing accounts
    (decided 2026-12-14). When that share is used up, a new email is told to try
    later. That shows which emails have accounts, which the maintainer accepted
    (2026-12-14).
  - Someone who knows the emails of a few existing accounts can still use up the
    day's codes, so people who need a code can't get one until the next day. Devices
    already signed in keep working. The maintainer accepted this for now
    (2026-12-15) and wants it fixed by design later, not with a cap per account.
- Remembered devices: a device stays signed in, with no new code, until the
  person signs out, or until it goes unused for more than 400 days.
- Signing out of this device, or of every device at once.
- My games, which in this change only shows the empty state. C2 adds games to it.
- My account, showing the account's email and the sign-out actions.
- Every page and the code email in Spanish (Argentina). English comes in C12.
- The working product name is **Amigo invisible** (U1, decided 2026-12-14). It
  lives in the messages file, the code email's template and the email sender name
  (locally in `supabase/config.jsonc`, in production in the hosted project's SMTP
  settings), so a later name is a text change in those three places.
- Tests run against local Supabase: `harness.yaml`'s `tests.setup` and the CI
  workflow start it before `npm test` (approved by the maintainer 2026-12-14).

## Capabilities

### New Capabilities

- `accounts`: signing in with an email code, the limits on it, remembered devices,
  signing out, My games (empty for now) and My account.
- `localization`: the app's language. In this change, Spanish (Argentina) only.

### Modified Capabilities

None. These are the first specs.

## Non-functional needs

- **Security:**
  - Codes are checked on the server only.
  - Device session secrets are random (256 bits) and stored only as hashes.
  - The session cookie is `HttpOnly`, `Secure` and `SameSite=Lax`.
  - Asking for a code answers the same whether or not the email has an account,
    except when the new emails' daily share is used up (accepted, see above).
  - All limits are enforced on the server.
  - A security review is required (auth, personal data, new dependencies).
- **Privacy:**
  - The app keeps only the account's email, its device sessions, and counters for the limits.
  - Counters store keyed hashes of emails and network addresses, never the values.
  - A refused request keeps no trace of the email it was for.
  - Kept for:
    - counters: 24 hours;
    - device sessions: until signed out, or 400 days unused;
    - in both cases, expired rows are deleted by the next request that touches the
      table, so in idle months they wait for it. Once the daily job exists, it
      deletes them every day;
    - Supabase Auth's copy of an email that never signed in: until a day after its
      last code. Removal runs with each code request until the daily job exists.
  - Supabase Auth also keeps each account's email and sign-in times, for as long as
    the account exists. Its audit log is cleared after 24 hours.
  - Resend, which sends the code emails, keeps a copy of each (the address and the
    subject with the code) for 30 days on every plan, per its documentation. The
    code is useless after 10 minutes. The deployment chore confirms the period on
    the account.
  - No analytics, no third-party scripts.
- **Accessibility:** WCAG 2.2 AA.
  - Errors are announced and tied to their field.
  - The code field offers the phone's one-time-code autofill.
  - Every touch target is at least 44 × 44 px.
  - Everything works by keyboard.
  - An automated accessibility check runs on every page in the end-to-end tests.
- **Scale and speed:** a few hundred accounts. The speed target (each page answers
  in under a second on a phone connection) is measured on the first deployment, in
  the deployment chore, since this change deploys nothing.

## Cost

$0 a month. Within the free plans of Supabase, Vercel and Resend, which are already
in `cost.allowed_services`. Sign-in emails use at most 30 of Resend's roughly 100
free daily emails.

## Impact

- **New code:**
  - pages: `/`, `/sign-in`, `/games`, `/account`;
  - server actions for asking for and checking codes, and for signing out;
  - a request check that renews the session cookie.
- **New database objects:** a first Supabase migration (an app role, accounts,
  device sessions, limit counters, row-level security), plus code email templates.
- **New dependencies:**
  - `postgres`, a database driver with no dependencies of its own;
  - `@axe-core/playwright`, for the accessibility checks.

  Supabase Auth is called over HTTP, without its client library.
- **Tests and CI:** Supabase starts before the tests, in `harness.yaml` and in
  `.github/workflows/test.yml`. End-to-end tests run one at a time, because they
  share one database.
- **Docs:**
  - `docs/product/capabilities.md` and `docs/product/ux.md`: U1 decided;
  - `docs/technical-design.md`: the code limits, which count per network address
    rather than per device.
