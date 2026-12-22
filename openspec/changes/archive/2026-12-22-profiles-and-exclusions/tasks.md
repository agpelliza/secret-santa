## 1. Foundations

- [x] 1.1 Check that join-by-link was merged and that this branch holds the latest main, before the approval; verify `harness check` replays this change's specs on main
- [x] 1.2 Write unit tests for cleaning a text and a wish, their limits, and web addresses (each case in the profiles spec, with letter case and trailing marks), and for joining two names with "y" or "e"; see them fail; implement src/domain/profile.ts, src/domain/web-addresses.ts and the joining in src/domain/names.ts; verify they pass
- [x] 1.3 Write database tests for the four tables and `links.renewed` (what `app` may do, own game, another account's game, pairs across games, a pair in either order, deleted with the person and the game) and add them to tests/db/role.test.ts; see them fail; write the migration; verify they pass
- [x] 1.4 Write database tests for each function with each kind of device and account, for the 20 wishes, for ids of another game, for an organizer who doesn't play, for a choice after a new link (the same answer whatever the hidden choice holds, and a refused save leaves it stored), for a suggestion about someone not listed, for an organizer who stops playing before a save or before a new link, for an organizer with two games, and for a save and a removal at once; see them fail; write the functions; verify they pass, and that they fail with the check of who may write removed

## 2. Profiles

- [x] 2.1 Write failing tests for profiles/see-a-person-s-profile#a-participant-opens-someone-s-profile, #the-organizer-opens-someone-s-profile, #someone-who-wrote-nothing and #someone-who-just-left (made ready through the database, since the forms come later); implement a person's page and the names that lead to it; verify they pass
- [x] 2.2 Write failing tests for profiles/write-a-profile (its six scenarios); implement "Tu perfil" and the text's form for both kinds of person; verify they pass
- [x] 2.3 Write failing tests for profiles/add-wishes (its eleven scenarios); implement; verify they pass
- [x] 2.4 Write failing tests for profiles/see-a-person-s-profile#nothing-is-shown-as-pending, #an-organizer-who-doesn-t-play, #stop-playing-and-play-again and #stop-playing-with-the-form-open; implement what is missing; verify they pass
- [x] 2.5 Write failing tests for profiles/text-people-write-is-shown-as-text (its five scenarios); implement; verify they pass

## 3. Exclusions

- [x] 3.1 Write failing tests for exclusions/suggest-who-to-separate (its eleven scenarios); implement; verify they pass
- [x] 3.2 Write failing tests for exclusions/choose-who-not-to-be-drawn-with (its fourteen scenarios), games/the-game-s-page#ways-into-profiles-and-exclusions and personal-links/the-participant-s-page#what-a-participant-can-do; implement; verify they pass
- [x] 3.3 Write failing tests for exclusions/choices-are-private (its nine scenarios) and exclusions/exclusions-follow-the-people#the-organizer-stops-playing #a-suggestion-not-shown-while-the-organizer-didn-t-play, #the-organizer-stops-playing-while-someone-chooses and #a-new-link-while-the-organizer-doesn-t-play; implement what is missing; verify they pass, that the first fails when a page is made to send the choices, and that #a-new-link-doesn-t-show-the-choice fails when `link_id` isn't compared

## 4. Removing, access and failures

- [x] 4.1 Change the test for participants/remove-a-person#remove-someone, and write failing tests for exclusions/exclusions-follow-the-people#remove-someone-excluded; change the options' words; verify they pass
- [x] 4.2 Write failing tests for profiles/only-yourself-can-write-your-profile (its seven scenarios) and exclusions/failures-with-exclusions#losing-access-while-choosing; implement what is missing; verify they pass, and that they fail with each access check removed
- [x] 4.3 Write failing tests for profiles/failures-with-a-profile (its five scenarios) and exclusions/failures-with-exclusions#saving-a-choice-fails, #opening-the-choice-fails, #the-connection-drops-while-choosing and #what-the-log-says-about-a-choice; implement; verify they pass
- [x] 4.4 Run the axe check on every new page and state, and check a 320 px wide screen and the size of every target; verify there are no violations

## 5. Finish

- [x] 5.1 Update docs/product/capabilities.md (the organizer suggests who to separate, each person has the last word, U6 decided), docs/product/ux.md (no tab bar yet, U6, the flows) and docs/technical-design.md (the four tables, what a link's device may write, who can see exclusions, what a new link hides); verify the links resolve
- [x] 5.2 Run `harness check` and `harness test`, then the code review with the security reviewer, at most two rounds; resolve blocking findings, or bring what is left after the second to the maintainer; record all findings in records/profiles-and-exclusions.yaml
- [x] 5.3 Run the app against local Supabase and walk the design's Verification list by hand; record evidence
- [x] 5.4 Compare the main screens with the approved prototype at phone and desktop sizes; record the result
- [x] 5.5 Record what was learned, and archive the change with `openspec archive profiles-and-exclusions`
