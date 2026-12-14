## 1. Foundations

- [ ] 1.1 Check against local Auth that an admin-created user gets a 6-digit sign-in code from `/otp`, that `/verify` with type `email` accepts it, that a new code cancels the earlier one, that the email goes through the catcher's SMTP with the sender name "Amigo invisible", that `/auth/v1` stays reachable with the Data API off, that the subject can include the code, that `postgres` may delete from `auth.users` and Auth's audit log, and what Auth stores per sign-in (one-time tokens, audit log); record the results, and if a check fails, stop and ask for a new approval of the fallback in design.md in records/organizer-sign-in.yaml
- [ ] 1.2 Add `postgres` and `@axe-core/playwright` at exact versions; verify `npm ci` and `npm run typecheck` pass
- [ ] 1.3 Configure local Supabase (templates, SMTP to the catcher, raised Auth limits) and extend tests/unit/supabase-config.test.ts to cover them; verify the test fails first, then passes
- [ ] 1.4 Add tests/support/env.mjs (with a fresh LIMITS_KEY), include tests/db in vitest.config.ts, start Supabase in harness.yaml `tests.setup` and in .github/workflows/test.yml, run Playwright with one worker; verify `harness test` reports strong red proof and the CI run starts Supabase
- [ ] 1.5 Write the first migration (schema `app`, role `app`, tables, row-level security, functions) and its database tests in tests/db, including tries at the same time, two first sign-ins at once, a failed resend keeping its tries, a try with no codes row, refusals changing nothing but the network counter, silent refusals storing no address, and pruning sparing recent codes; verify each test fails before the migration and passes after
- [ ] 1.6 Add the database and Auth clients, keyed hashing (refusing to run without a valid LIMITS_KEY), network address grouping, the 1.5-second minimum response time, the session cookie, `src/proxy.ts` and the `/session/expired` handler, with unit tests; verify they pass
- [ ] 1.7 Add the design tokens and the components the prototype lists; verify the home page test from the scaffold still passes

## 2. Home page

- [ ] 2.1 Write failing tests for accounts/home-page#signed-out-visitor and accounts/home-page#signed-in-visitor; implement; verify they pass

## 3. Ask for a sign-in code

- [ ] 3.1 Write failing tests for accounts/ask-for-a-sign-in-code#valid-email and accounts/ask-for-a-sign-in-code#incomplete-email; implement; verify they pass
- [ ] 3.2 Write failing tests for accounts/ask-for-a-sign-in-code#code-email-content and localization/spanish-argentina#emails-in-spanish, reading the caught email; implement; verify they pass
- [ ] 3.3 Write failing tests for accounts/ask-for-a-sign-in-code#ask-for-another-code, accounts/ask-for-a-sign-in-code#new-code-new-tries and accounts/ask-for-a-sign-in-code#change-the-email; implement; verify they pass
- [ ] 3.4 Write failing tests for accounts/ask-for-a-sign-in-code#code-step-after-15-minutes, accounts/ask-for-a-sign-in-code#another-code-restarts-the-15-minutes and accounts/ask-for-a-sign-in-code#same-account-whatever-the-letter-case; implement; verify they pass
- [ ] 3.5 Write failing tests for accounts/ask-for-a-sign-in-code#another-code-refused (end to end) and accounts/ask-for-a-sign-in-code#another-code-can-t-be-sent (unit, with Auth answering an error); implement; verify they pass

## 4. Sign in with the code

- [ ] 4.1 Write failing tests for accounts/sign-in-with-the-code#correct-code, accounts/sign-in-with-the-code#wrong-code and accounts/sign-in-with-the-code#last-try-left; implement; verify they pass
- [ ] 4.2 Write failing tests for accounts/sign-in-with-the-code#fifth-wrong-try, accounts/sign-in-with-the-code#too-many-wrong-tries and accounts/sign-in-with-the-code#tries-sent-at-the-same-time; implement; verify they pass
- [ ] 4.3 Write failing tests for accounts/sign-in-with-the-code#not-six-digits and accounts/sign-in-with-the-code#expired-code; implement; verify they pass
- [ ] 4.4 Write a failing unit test for accounts/sign-in-with-the-code#code-can-t-be-checked with Auth answering an error or timing out; implement; verify it passes

## 5. Limits

- [ ] 5.1 Write failing tests for accounts/limits-on-sign-in-codes#too-soon-for-another-code and accounts/limits-on-sign-in-codes#too-many-codes-for-one-email; implement; verify they pass
- [ ] 5.2 Write failing tests for accounts/limits-on-sign-in-codes#too-many-requests-from-one-network, accounts/limits-on-sign-in-codes#ipv6-addresses-in-one-block and accounts/limits-on-sign-in-codes#too-many-wrong-codes-from-one-network; implement; verify they pass
- [ ] 5.3 Write failing tests for accounts/limits-on-sign-in-codes#new-emails-daily-share-used-up, accounts/limits-on-sign-in-codes#codes-typed-after-a-silent-refusal, accounts/limits-on-sign-in-codes#existing-accounts-keep-their-share and accounts/limits-on-sign-in-codes#daily-email-budget-used-up; implement; verify they pass
- [ ] 5.4 Write a failing database test for accounts/limits-on-sign-in-codes#refused-requests-keep-nothing; implement; verify it passes
- [ ] 5.5 Write a failing unit test for accounts/limits-on-sign-in-codes#email-can-t-be-sent with Auth answering an error; implement; verify it passes

## 6. Remembered devices

- [ ] 6.1 Write failing tests for accounts/remember-the-device#reopen-the-app and accounts/remember-the-device#two-devices; implement; verify they pass
- [ ] 6.2 Write failing tests for accounts/remember-the-device#back-after-months and accounts/remember-the-device#unused-for-over-400-days; implement; verify they pass
- [ ] 6.3 Write failing tests for accounts/remember-the-device#signed-out-device-opens-my-games and accounts/remember-the-device#signed-in-device-opens-sign-in; implement; verify they pass

## 7. Signing out, My games, language

- [ ] 7.1 Write failing tests for accounts/sign-out#sign-out-of-this-device, accounts/sign-out#sign-out-of-every-device, accounts/sign-out#the-other-device-afterwards (checking there is no redirect loop) and accounts/sign-out#cancel-signing-out-everywhere; implement; verify they pass
- [ ] 7.2 Write a failing test for accounts/my-games#no-games; implement; verify it passes
- [ ] 7.3 Write a failing test for localization/spanish-argentina#pages-declare-spanish covering every page, with an accessibility check on each; implement; verify it passes

## 8. Docs

- [ ] 8.1 Update docs/product/capabilities.md and docs/product/ux.md (U1 decided, C1's specs written) and docs/technical-design.md (limits per network address, the daily split); verify the links resolve

## 9. Finish

- [ ] 9.1 Run `harness check`, `harness test` and the code review; resolve blocking findings and record all findings in records/organizer-sign-in.yaml
- [ ] 9.2 Run the app against local Supabase, sign in, sign out, and walk every error state; record evidence in records/organizer-sign-in.yaml
- [ ] 9.3 Compare each screen with the approved prototype at phone and desktop sizes, and do a VoiceOver pass; record the result
- [ ] 9.4 Record what was learned, and archive the change with `openspec archive organizer-sign-in`
