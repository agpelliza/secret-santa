## 1. Foundations

- [x] 1.1 Check that profiles-and-exclusions was merged and that this branch holds the latest main, before the approval; verify `harness check` replays this change's specs on main
- [x] 1.2 Write unit tests for joining any number of names with "y" or "e"; see them fail; extend src/domain/names.ts; verify they pass
- [x] 1.3 Write database tests for `drawn_at`, `own_list`, `stuck`, `named`, `left_out`, `secret.pairs` and `secret.seen` (what `app` may do, pairs across games, giving or receiving twice, giving to oneself, deleted with the person and the game) and add them to tests/db/role.test.ts; see them fail; write the migration; verify they pass
- [x] 1.4 Write database tests for `draw`: draw/run-the-draw#kept-apart, #a-choice-made-with-an-earlier-link-counts, #chance-decides, #drawn-at-the-same-time and #after-the-delivery-date, draw/say-when-the-draw-can-t-be-done#a-large-group-kept-apart, #made-impossible-on-purpose, #trying-again-to-find-out, #a-removed-suggestion, #the-suggestions-are-enough-without-the-organizer-s-own-choice and #a-game-arranged-to-ask-about-two-people, draw/draw-with-the-organizer-s-own-list#only-the-list-counts and #the-list-changed-in-another-tab, random games against an exhaustive search, random games whose organizer's part is enough against what the others chose, the exact method when no shuffle works, a game of 50 with many people kept apart drawn and refused within a second, and each kind of account; see them fail; write the functions; verify they pass
- [x] 1.5 Write database tests for `reveal` with each kind of device and account, before and after the draw, for an organizer who doesn't play, and for what `participant_game` says after each kind of new link; see them fail; write the functions; verify they pass, and that they fail with the check of who asks removed
- [x] 1.6 Write database tests for a closed game, with the app's own checks and without them, including participants/the-list-closes-with-the-draw#removing-and-drawing-at-the-same-time and exclusions/exclusions-close-with-the-draw#choosing-while-the-draw-runs; see them fail; write the policies, the trigger and the new answers; verify they pass

## 2. The draw

- [x] 2.1 Write failing tests for the remaining scenarios of draw/run-the-draw and for games/the-game-s-page#ready-to-draw; implement the page that asks and its action; verify they pass
- [x] 2.2 Move handing a message over out of the people's list, with C3's tests passing unchanged; write failing tests for the remaining scenarios of draw/say-when-the-draw-can-t-be-done; implement; verify they pass, and that #nothing-says-who-chose fails when the answer is made to depend on it
- [x] 2.3 Write failing tests for the remaining scenarios of draw/draw-with-the-organizer-s-own-list and exclusions/suggest-who-to-separate#opened-to-decide-alone; implement, with the line on the participant's page; verify they pass, and that #the-list-stays-with-those-it-names fails when the page is made to send the list
- [x] 2.4 Change the test for exclusions/choose-who-not-to-be-drawn-with#what-the-page-explains; see it fail; add the sentence; verify it passes

## 3. The reveal

- [x] 3.1 Write failing tests for draw/reveal-who-you-give-to (its eight scenarios), games/the-game-s-page#after-the-draw and personal-links/the-participant-s-page#the-game-was-drawn; implement; verify they pass
- [x] 3.2 Write failing tests for draw/a-new-link-after-the-draw (its five scenarios) and personal-links/a-new-link-replaces-the-old-one#a-new-link-once-the-game-is-drawn; implement; verify they pass
- [x] 3.3 Write failing tests for draw/tell-everyone (its four scenarios); implement; verify they pass
- [x] 3.4 Write failing tests for draw/nobody-sees-anyone-else-s (its five scenarios); implement what is missing; verify they pass, and that they fail when a page is made to send the pair and with each access check removed

## 4. What closes, and failures

- [x] 4.1 Write failing tests for the remaining scenarios of participants/the-list-closes-with-the-draw and exclusions/exclusions-close-with-the-draw, and for games/edit-the-game-s-details#edit-after-the-draw and #stop-playing-from-an-open-form; implement; verify they pass
- [x] 4.2 Write failing tests for draw/failures-with-the-draw (its six scenarios); implement what is missing; verify they pass
- [x] 4.3 Run the axe check on every new page and state, and check a 320 px wide screen and the size of every target; verify there are no violations

## 5. Finish

- [x] 5.1 Update docs/product/brief.md (the organizer's own list, where it says that draws respect exclusions and are refused; and, in the success line about pairs and in D2, that they are never shown but can be worked out in small or arranged games), docs/product/capabilities.md (S2, the draw and its limits as decided), docs/product/ux.md (the draw's flow, S2, S3) and docs/technical-design.md (the draw in the database, the pairs' tables and functions, what closes), and set C5's status, stories and pull request in docs/product/story-map.html; update README.md (the Status paragraph, steps 5 and 6 of "How the game works", and "What the app promises" where the built draw differs from it); verify the links resolve
- [x] 5.2 Run `harness check` and `harness test`, then the code review with the security reviewer, at most two rounds; resolve blocking findings, or bring what is left after the second to the maintainer; record all findings in records/draw-and-reveal.yaml
- [x] 5.3 Run the app against local Supabase and walk the design's Verification list by hand; record evidence
- [x] 5.4 Compare the main screens with the approved prototype at phone and desktop sizes; record the result
- [x] 5.5 Record what was learned, and archive the change with `openspec archive draw-and-reveal`
