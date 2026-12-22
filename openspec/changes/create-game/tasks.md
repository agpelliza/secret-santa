## 1. Foundations

- [x] 1.1 Confirm the chore that makes `npm test` run both suites is on main, and merge main into this branch; verify with a unit test broken on purpose that the end-to-end tests still run and the command fails
- [x] 1.2 Write database tests for the new tables' checks, grants and policies (own game, another account's game, nobody signed in, the organizer's row, the columns `app` can't change) and add both tables to tests/db/role.test.ts; see them fail; write the migration; verify they pass
- [x] 1.3 Write unit tests for src/domain/ (names, lists, repeated names, budget, date range at both ends, 29 February, accents in two forms, zero-width and direction characters, tabs, every list mark, a "y" left at the start or the end, an "e" left at the start, "e" before "i", "í" and "hi", emails stuck to a name or with two "@", a list of 20.000 and 20.001 characters); see them fail; implement; verify they pass
- [ ] 1.4 Add the messages, the new components, the header's link and `/games/:path*` to the never-cached pages; verify `npm run typecheck` and C1's tests pass

## 2. Create a game

- [ ] 2.1 Write failing tests for games/only-the-organizer-can-open-a-game#signed-out-device-opens-a-game and #signed-out-device-sends-a-change (creating), games/create-a-game#game-created, #only-the-required-details, #one-end-of-the-budget, #organizer-who-doesn-t-play and localization/dates-money-and-plurals#date-and-budget, #one-person, #device-in-another-time-zone; implement the form, its action and the game's page; verify they pass
- [ ] 2.2 Write a failing test for games/only-the-organizer-can-open-a-game#someone-else-s-game (the game's page: the organizer opens it, another account can't); implement; verify it passes, and that it fails with the policy removed
- [ ] 2.3 Write failing tests for games/create-a-game#missing-names, #name-too-long, #organizer-s-name-too-long, #date-out-of-range, #today-in-buenos-aires, #budget-upside-down and #budget-that-isn-t-a-whole-amount; implement the errors and moving focus to the first one; verify they pass
- [ ] 2.4 Write failing tests for games/create-a-game#too-many-games (at 19, 20 and 21) and #games-created-at-the-same-time; implement the limit and its lock; verify they pass, and that the second fails with the lock removed

## 3. My games

- [ ] 3.1 Write failing tests for accounts/my-games#no-games, #games-in-order, #games-on-the-same-day and #only-my-games (which also shows the other account its own game); implement the list; verify they pass

## 4. Add people

- [ ] 4.1 Write failing tests for participants/add-people#add-one-person, #paste-a-list, #numbered-or-bulleted-list, #list-written-as-a-sentence, #list-from-a-spreadsheet, #list-with-emails (reading every column of both tables) and #names-shown-as-text, and games/the-game-s-page#reopen-a-game; write a failing test for games/only-the-organizer-can-open-a-game#changing-someone-else-s-game (adding), and add this page and its action to the tests for someone else's game and for a signed-out device; see them fail; implement the page, its preview and its action; verify they pass
- [ ] 4.2 Write failing tests for participants/add-people#nothing-to-add, #person-s-name-too-long and #list-too-long, and participants/no-repeated-names#someone-already-in-the-game, #repeated-within-the-list, #only-repeated-names and #same-name-in-two-games; implement; verify they pass
- [ ] 4.3 Write failing tests for participants/limit-of-people#list-over-the-limit, #game-already-full and #lists-sent-at-the-same-time; implement; verify they pass, and that the last fails with the lock removed
- [ ] 4.4 Write failing tests for games/the-game-s-page#fewer-than-three-people and #enough-people; implement; verify they pass

## 5. Remove and edit

- [ ] 5.1 Write failing tests for participants/remove-a-person#remove-someone, #organizer-can-t-be-removed and #already-removed; add removing to the tests for changing someone else's game and for a signed-out device; see them fail; implement; verify they pass
- [ ] 5.2 Write failing tests for games/edit-the-game-s-details#change-the-details, #stop-playing, #invalid-change, #date-already-passed and #leave-without-saving, and participants/no-repeated-names#organizer-takes-a-used-name; add this page and its action to the tests for someone else's game, for changing it and for a signed-out device; see them fail; implement; verify they pass

## 6. Access and failures

- [ ] 6.1 Check that games/only-the-organizer-can-open-a-game's tests cover every page and every action, and ids that aren't uuids; verify they fail with each policy removed, and with `requireAccount()` removed from each action
- [ ] 6.2 Write failing tests for games/failures-with-a-game#creating-fails (and editing), #adding-people-fails, #removing-someone-fails, #opening-a-game-fails and #pressing-create-twice, with each change also tried without the right to run `session_account`, and a test that the logs carry no name; implement; verify they pass
- [ ] 6.3 Run the axe check on every new page, with and without errors; verify there are no violations

## 7. Finish

- [ ] 7.1 Update docs/technical-design.md (the `games` and `members` tables as built, `src/domain/`, the limits) and check docs/product/capabilities.md and docs/product/ux.md still match; verify the links resolve
- [ ] 7.2 Run `harness check` and `harness test`, then the code review with the security reviewer, at most two rounds; resolve blocking findings, or bring what is left after the second to the maintainer; record all findings in records/create-game.yaml
- [ ] 7.3 Run the app against local Supabase and walk the design's Verification list by hand; record evidence
- [ ] 7.4 Compare the main screens with the approved prototype at phone and desktop sizes; record the result
- [ ] 7.5 Record what was learned, and archive the change with `openspec archive create-game`
