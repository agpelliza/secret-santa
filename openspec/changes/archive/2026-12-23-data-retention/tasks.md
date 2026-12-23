## 1. Foundations

- [x] 1.1 Check that this branch holds the latest main, before the approval; verify `harness check` replays this change's specs on main
- [x] 1.2 Move the test games with fixed delivery dates to dates relative to today; verify every existing test passes
- [x] 1.3 Write database tests for `keep_months`, `delete_on`, `last_used_on` and what `app` may do with them, and add them to tests/db/role.test.ts, with data-retention/delete-a-game-when-its-time-ends#a-shorter-month and #today-in-buenos-aires; see them fail; write the migration; verify they pass
- [x] 1.4 Write database tests for `clean_up_games`: the remaining scenarios of data-retention/delete-a-game-when-its-time-ends, data-retention/nothing-remains-of-a-deleted-game#look-for-what-is-left, data-retention/the-daily-cleanup#changed-while-the-cleanup-runs and #seen-while-the-game-is-deleted, and a game of 50 deleted within a second; see them fail; write the function, and lock the game first in `reveal`; verify they pass
- [x] 1.5 Write database tests for `clean_up_accounts` and `clean_up_sign_ins`: data-retention/delete-unused-accounts (all but #come-back-later and #what-my-account-says), data-retention/the-daily-cleanup#old-sign-in-data, an account that creates a game meanwhile, and a visit at the same moment; see them fail; write the functions, and move `last_used_on` on with each use, the account before its sessions; verify they pass

## 2. How long to keep a game

- [x] 2.1 Write failing unit and end-to-end tests for games/create-a-game#how-long-to-keep-it and #a-time-that-isn-t-offered; implement the field, with the budget read in a function of its own; verify they pass
- [x] 2.2 Write failing tests for games/edit-the-game-s-details#keep-it-for-less-time, #a-time-that-already-passed, #a-time-that-ends-tomorrow (a database test, with a fixed today) and #edit-on-the-last-day; implement; verify they pass
- [x] 2.3 Write failing tests for data-retention/show-when-a-game-will-be-deleted; implement on the three pages; verify they pass

## 3. Deleting by hand

- [x] 3.1 Write failing tests for data-retention/delete-a-game-now (its ten scenarios); implement the page, its action and the way in from "Editar"; verify they pass, and that they fail with each access check removed
- [x] 3.2 Change the test for personal-links/links-that-don-t-work#replaced-removed-or-made-up, with a link to a deleted game; see it fail; change the text; verify it passes
- [x] 3.3 Write failing tests for data-retention/failures-when-deleting-a-game; implement what is missing; verify they pass

## 4. The daily cleanup

- [x] 4.1 Write failing tests for data-retention/the-daily-cleanup#called-without-the-secret, #run-twice and #one-part-fails, and data-retention/nothing-remains-of-a-deleted-game#what-the-log-says; add `CRON_SECRET` to src/server/env.ts and tests/support/env.mjs; implement the address; verify they pass
- [x] 4.2 Write a unit test that vercel.json schedules once a day an address that exists; see it fail; add vercel.json; verify it passes
- [x] 4.3 Write failing tests for data-retention/delete-unused-accounts#come-back-later and #what-my-account-says; implement the sentence; verify they pass
- [x] 4.4 Write end-to-end tests that call the address and then open the pages, for data-retention/delete-a-game-when-its-time-ends#the-day-comes and data-retention/delete-unused-accounts#a-year-without-use and #only-a-participant-s-page; see them fail without the cleanup; verify they pass
- [x] 4.5 Run the axe check on every new page and state, and check a 320 px wide screen and the size of every target; verify there are no violations

## 5. Finish

- [x] 5.1 Update docs/product/capabilities.md (U5, data retention and deleting a game as decided), docs/product/ux.md (the phases, the settings and the link that doesn't work), docs/technical-design.md (scheduled work as built, `CRON_SECRET`, pruning, the new columns, what a restored backup must do, and the health check as a condition for real use), docs/product/story-map.html (C6's status and stories) and README.md (the status and how data is kept); verify the links resolve
- [x] 5.2 Run `harness check` and `harness test`, then the code review with the security reviewer, at most two rounds; resolve blocking findings, or bring what is left after the second to the maintainer; record all findings in records/data-retention.yaml
- [x] 5.3 Run the app against local Supabase and walk the design's Verification list by hand; record evidence
- [x] 5.4 Compare the main screens with the approved prototype at phone and desktop sizes; record the result
- [x] 5.5 Record what was learned, and archive the change with `openspec archive data-retention`
