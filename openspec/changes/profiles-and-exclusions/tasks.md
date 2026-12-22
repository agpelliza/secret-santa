## 1. Foundations

- [ ] 1.1 Check that join-by-link was merged and that this branch holds the latest main, before the approval; verify `harness check` replays this change's specs on main
- [ ] 1.2 Write unit tests for cleaning a text and a wish, their limits, and web addresses (each case in the profiles spec, with letter case and trailing marks); see them fail; implement src/domain/profile.ts and src/domain/web-addresses.ts; verify they pass
- [ ] 1.3 Write database tests for the four tables (what `app` may do, own game, another account's game, pairs across games, a pair in either order, deleted with the person and the game) and add them to tests/db/role.test.ts; see them fail; write the migration; verify they pass
- [ ] 1.4 Write database tests for each function with each kind of device and account, for the 20 wishes, for ids of another game, for an organizer who doesn't play, and for a save and a removal at once; see them fail; write the functions; verify they pass, and that they fail with the check of who may write removed

## 2. Profiles

- [ ] 2.1 Write failing tests for profiles/write-a-profile#write-it, #the-organizer-writes-theirs, #change-it-and-clear-it, #cleaning-the-text, #text-too-long and #who-will-read-it; implement "Tu perfil" and the text's form for both kinds of person; verify they pass
- [ ] 2.2 Write failing tests for profiles/add-wishes#add-a-wish, #add-another-after-going-back, #only-a-title, #change-a-wish, #delete-a-wish, #wish-without-a-title, #wish-too-long, #too-many-wishes, #deleted-in-another-tab and #deleted-twice; implement; verify they pass
- [ ] 2.3 Write failing tests for profiles/see-a-person-s-profile (its eight scenarios), games/the-game-s-page#ways-into-profiles-and-separating-people and personal-links/the-participant-s-page#what-a-participant-can-do; implement a person's page and the ways into it; verify they pass
- [ ] 2.4 Write failing tests for profiles/text-people-write-is-shown-as-text (its four scenarios); implement; verify they pass

## 3. Exclusions

- [ ] 3.1 Write failing tests for exclusions/choose-who-not-to-be-drawn-with (its six scenarios); implement; verify they pass
- [ ] 3.2 Write failing tests for exclusions/separate-two-people (its nine scenarios); implement; verify they pass
- [ ] 3.3 Write failing tests for exclusions/exclusions-are-private (its five scenarios) and exclusions/exclusions-follow-the-people#the-organizer-stops-playing; implement what is missing; verify they pass, and that the first fails when a page is made to send the marks

## 4. Removing, access and failures

- [ ] 4.1 Change the test for participants/remove-a-person#remove-someone, and write failing tests for exclusions/exclusions-follow-the-people#remove-someone-excluded; change the options' words; verify they pass
- [ ] 4.2 Write failing tests for profiles/only-yourself-can-write-your-profile (its six scenarios) and exclusions/failures-with-exclusions#losing-access-while-choosing; implement what is missing; verify they pass, and that they fail with each access check removed
- [ ] 4.3 Write failing tests for profiles/failures-with-a-profile (its five scenarios) and exclusions/failures-with-exclusions#saving-a-choice-fails, #the-connection-drops-while-choosing and #what-the-log-says-about-a-choice; implement; verify they pass
- [ ] 4.4 Run the axe check on every new page and state, and check a 320 px wide screen and the size of every target; verify there are no violations

## 5. Finish

- [ ] 5.1 Update docs/product/capabilities.md (the organizer may separate people, U6 decided), docs/product/ux.md (no tab bar yet, U6, the flows) and docs/technical-design.md (the four tables, what a link's device may write, who can see exclusions); verify the links resolve
- [ ] 5.2 Run `harness check` and `harness test`, then the code review with the security reviewer, at most two rounds; resolve blocking findings, or bring what is left after the second to the maintainer; record all findings in records/profiles-and-exclusions.yaml
- [ ] 5.3 Run the app against local Supabase and walk the design's Verification list by hand; record evidence
- [ ] 5.4 Compare the main screens with the approved prototype at phone and desktop sizes; record the result
- [ ] 5.5 Record what was learned, and archive the change with `openspec archive profiles-and-exclusions`
