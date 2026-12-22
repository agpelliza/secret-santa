## 1. Foundations (no scenario behavior)

- [x] 1.1 Add `postgres` and `@axe-core/playwright` at exact versions; verify `npm ci` and `npm run typecheck` pass
- [x] 1.2 Configure local Supabase as on spike/auth-checks (templates, SMTP to the catcher with the sender name, raised Auth limits) and extend tests/unit/supabase-config.test.ts to cover them; verify the test fails first, then passes
- [x] 1.3 Add tests/support/env.mjs (writing DATABASE_URL, SUPABASE_URL, SUPABASE_SECRET_KEY, a fresh LIMITS_KEY and TRUST_PROXY_HEADERS, and stopping with a clear message when the running Auth has older settings than supabase/config.jsonc), include tests/db in vitest.config.ts, start Supabase in harness.yaml `tests.setup` and in .github/workflows/test.yml, run Playwright with one worker, and note in CLAUDE.md that `harness test` leaves the local database at main's schema and `npm run db:reset` restores it; verify `harness test` passes (its red proof is weak for this change, see design.md, Tests) and the CI run starts Supabase
- [x] 1.4 Write the first migration with only the schema `app`, the role `app`, the tables and row-level security, and database tests for the role and its policies; verify they fail before the migration and pass after
- [x] 1.5 Add the database client, the Auth client, keyed hashing (refusing to run without a valid LIMITS_KEY) and the messages and cookie helpers, with unit tests; verify they pass
- [x] 1.6 Add the design tokens and the components the prototype lists, without pending states (task 7.2 adds them); verify the home page test from the scaffold still passes

## 2. Home page

- [x] 2.1 Write failing tests for accounts/home-page#signed-out-visitor and accounts/home-page#signed-in-visitor; implement the page and the proxy's redirect; verify they pass

## 3. Ask for a sign-in code

- [x] 3.1 Write failing tests for accounts/ask-for-a-sign-in-code#valid-email and accounts/ask-for-a-sign-in-code#incomplete-email; implement `begin_code` with no limits yet (each limit is added in its 5.x task, after that test fails), `code_sent`, the sign-in cookie with its sign-in value, and the email step; verify they pass
- [x] 3.2 Write failing tests for accounts/ask-for-a-sign-in-code#address-the-sign-in-service-rejects (a unit test with a fake Auth answering 400 validation_failed), accounts/ask-for-a-sign-in-code#code-email-content and localization/spanish-argentina#emails-in-spanish, reading the caught email; implement; verify they pass
- [x] 3.3 Write failing tests for accounts/ask-for-a-sign-in-code#ask-for-another-code, accounts/ask-for-a-sign-in-code#new-code-new-tries and accounts/ask-for-a-sign-in-code#change-the-email (including the header's back button and a reload afterwards); implement; verify they pass
- [x] 3.4 Write failing tests for accounts/ask-for-a-sign-in-code#code-step-after-15-minutes (by moving time in the database, and by deleting the sign-in cookie), accounts/ask-for-a-sign-in-code#another-device-asked-later (two browser contexts, plus a database test that a different device hash spends no try), accounts/ask-for-a-sign-in-code#another-code-restarts-the-15-minutes, accounts/ask-for-a-sign-in-code#reopen-the-code-step and accounts/ask-for-a-sign-in-code#empty-after-signing-out; implement `code_step` and the cookie's lifetime; verify they pass
- [x] 3.5 Write failing tests for accounts/ask-for-a-sign-in-code#another-code-refused (end to end), and for accounts/ask-for-a-sign-in-code#another-code-can-t-be-sent (unit with a fake Auth, plus a database test that `undo_code` keeps the earlier code's tries); implement `undo_code`; verify they pass
- [x] 3.6 Write a failing test for accounts/ask-for-a-sign-in-code#same-account-whatever-the-letter-case; implement `sign_in`, with a database test of two first sign-ins at once; verify they pass

## 4. Sign in with the code

- [x] 4.1 Write failing tests for accounts/sign-in-with-the-code#correct-code, accounts/sign-in-with-the-code#wrong-code and accounts/sign-in-with-the-code#last-try-left; implement `take_try`, `code_right` and the code step; verify they pass
- [x] 4.2 Write failing tests for accounts/sign-in-with-the-code#fifth-wrong-try, accounts/sign-in-with-the-code#too-many-wrong-tries and accounts/sign-in-with-the-code#tries-sent-at-the-same-time (a database test on concurrent connections); implement the row lock; verify they pass
- [x] 4.3 Write failing tests for accounts/sign-in-with-the-code#code-pasted-with-spaces, accounts/sign-in-with-the-code#not-six-digits and accounts/sign-in-with-the-code#expired-code; implement; verify they pass
- [x] 4.4 Write failing unit tests for accounts/sign-in-with-the-code#code-can-t-be-checked (Auth answering 5xx, 429, a network error, or timing out) and accounts/sign-in-with-the-code#unrecognized-answer-counts-as-a-wrong-try (a 4xx with an unknown error code, which is also logged); implement `give_back_try`; verify they pass

## 5. Limits

- [x] 5.1 Write failing tests for accounts/limits-on-sign-in-codes#too-soon-for-another-code and accounts/limits-on-sign-in-codes#too-many-codes-for-one-email; implement; verify they pass
- [x] 5.2 Write failing tests for accounts/limits-on-sign-in-codes#too-many-requests-from-one-network, accounts/limits-on-sign-in-codes#ipv6-addresses-in-one-block and accounts/limits-on-sign-in-codes#too-many-wrong-codes-from-one-network (counting expired, used-up and no-code checks too) and accounts/limits-on-sign-in-codes#code-request-after-many-failed-checks; implement network address grouping and the per-network counts; verify they pass
- [x] 5.3 Write failing tests for accounts/limits-on-sign-in-codes#new-emails-daily-share-used-up, accounts/limits-on-sign-in-codes#existing-accounts-keep-their-share and accounts/limits-on-sign-in-codes#daily-email-budget-used-up; implement; verify they pass
- [x] 5.4 Write a failing database test for accounts/limits-on-sign-in-codes#refused-requests-keep-nothing, comparing stored state before and after each refusal; implement; verify it passes
- [x] 5.5 Write failing unit tests for accounts/limits-on-sign-in-codes#email-can-t-be-sent, accounts/limits-on-sign-in-codes#sending-takes-too-long and accounts/limits-on-sign-in-codes#tries-after-a-send-that-took-too-long with a fake Auth, and database tests for the carried-over tries; implement; verify they pass
- [x] 5.6 Write a failing database test that pruning spares a user created a moment ago by a request in flight and a user with a recent code; implement `prune_unverified`; verify it passes

## 6. Remembered devices

- [x] 6.1 Write failing tests for accounts/remember-the-device#reopen-the-app and accounts/remember-the-device#two-devices; implement `start_session`, `session_account` and the cookie renewal in the proxy; verify they pass
- [x] 6.2 Write failing tests for accounts/remember-the-device#back-after-months and accounts/remember-the-device#unused-for-over-400-days; implement; verify they pass
- [x] 6.3 Write failing tests for accounts/remember-the-device#signed-out-device-opens-my-games and accounts/remember-the-device#signed-in-device-opens-sign-in; implement; verify they pass

## 7. Signing out, failures, My games, language

- [x] 7.1 Write failing tests for accounts/sign-out#sign-out-of-this-device, accounts/sign-out#sign-out-of-every-device, accounts/sign-out#the-other-device-afterwards (checking there is no redirect loop) and accounts/sign-out#cancel-signing-out-everywhere, and accounts/sign-out#signing-out-fails (revoking and restoring `app`'s right to delete sessions); implement the sign-outs, deleting the cookie only after the rows, and `/session/expired`; verify they pass
- [x] 7.2 Write failing unit tests for accounts/failures-on-the-app-s-side#failure-while-asking-for-a-code, accounts/failures-on-the-app-s-side#failure-that-can-t-be-undone, accounts/failures-on-the-app-s-side#failure-after-the-code-was-sent (plus database tests driving the real functions through each), accounts/failures-on-the-app-s-side#failure-while-checking-a-code, accounts/failures-on-the-app-s-side#failure-while-giving-a-try-back and accounts/failures-on-the-app-s-side#failure-after-the-code-was-accepted, and end-to-end tests for accounts/failures-on-the-app-s-side#pressing-twice and accounts/failures-on-the-app-s-side#failure-while-opening-a-page (revoking and restoring `app`'s right to run `session_account`); implement the transaction steps, the pending buttons and the error page; verify they pass
- [x] 7.3 Write a failing test for accounts/my-games#no-games; implement; verify it passes
- [x] 7.4 Write failing tests for localization/spanish-argentina#pages-declare-spanish covering every page, with an accessibility check on each, and for localization/spanish-argentina#page-not-found-in-spanish; implement the not-found page; verify they pass

## 8. Docs

- [x] 8.1 Update docs/product/capabilities.md and docs/product/ux.md (U1 decided, C1's specs written) and docs/technical-design.md (limits per network address, the daily split, the accepted risks; in Identity, that an Auth user is created before the code is verified and the account only after, and that unverified Auth users are pruned; in Abuse, that limits count per email and per network address, with Supabase's own limits raised above the app's); verify the links resolve

## 9. Finish

- [x] 9.1 Run `harness check`, `harness test` and the code review, including the security reviewer; resolve blocking findings and record all findings in records/organizer-sign-in.yaml
- [x] 9.2 Run the app against local Supabase, sign in, sign out, and walk the common error states by hand (the end-to-end tests cover the rest); record evidence in records/organizer-sign-in.yaml
- [x] 9.3 Compare the main screens with the approved prototype at phone and desktop sizes; record the result (the VoiceOver pass is deferred until after the MVP, see T12 in docs/technical-design.md)
- [ ] 9.4 Record what was learned, and archive the change with `openspec archive organizer-sign-in`
