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
- Limits that stop guessing and email abuse: 5 wrong tries per code, codes valid
  for 10 minutes, a wait between codes for one email, hourly limits per email and
  per network address, and at most 30 code emails a day across the app (the free
  email plan allows about 100, and game emails need the rest).
- Remembered devices: a device stays signed in, with no new code, until the
  person signs out, or until it goes unused for more than 400 days.
- Signing out of this device, or of every device at once.
- My games, which in this change only shows the empty state. C2 adds games to it.
- My account, showing the account's email and the sign-out actions.
- Every page and the code email in Spanish (Argentina). English comes in C12.
- The working product name is **Amigo invisible** (U1, decided 2026-12-14). It
  lives only in the messages file, so a later name is a text change.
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
  - Asking for a code answers the same whether or not the email has an account.
  - All limits are enforced on the server.
  - A security review is required (auth, personal data, new dependencies).
- **Privacy:**
  - The app keeps only the account's email, its device sessions, and short-lived
    counters for the limits.
  - Counters store keyed hashes of emails and network addresses, never the values,
    and are deleted after 24 hours.
  - No analytics, no third-party scripts.
- **Accessibility:** WCAG 2.2 AA.
  - Errors are announced and tied to their field.
  - The code field offers the phone's one-time-code autofill.
  - Every touch target is at least 44 × 44 px.
  - Everything works by keyboard.
  - An automated accessibility check runs on every page in the end-to-end tests.
- **Scale and speed:** a few hundred accounts. Each page answers in under a second
  on a phone connection, from São Paulo.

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
