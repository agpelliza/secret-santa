## 1. Foundations

- [x] 1.1 Check that create-game was merged, and main brought into this branch, before the approval; verify `harness check` replays this change's specs on main
- [x] 1.2 Write unit tests for the token (right, cut, one bit changed, another key, not base64url, not canonical, no key) and for the names of apps' own browsers; see them fail; implement both, with `LINKS_KEY` in src/server/env.ts and tests/support/env.mjs; verify they pass
- [x] 1.3 Write database tests for `app.links` (own game, another account's game, nobody signed in, the organizer's row, the columns `app` can't read or write, `used` following `device_hash`, deleted with the person) and add it to tests/db/role.test.ts; see them fail; write the migration, with links for people already in games, and insert links when adding people; verify they pass
- [x] 1.4 Write database tests for `open_link`, `use_link` and `participant_game` for each kind of device and account, for what each answer leaves out, and for two connections using a link at once; see them fail; write the functions; verify they pass

## 2. Join

- [x] 2.1 Write failing tests for personal-links/confirm-who-you-are#yes-it-s-me, #what-an-unused-link-shows, #a-message-app-opens-the-link-for-a-preview and #this-isn-t-me, and personal-links/one-device-per-link#reopen-on-the-same-device, #back-after-months (on both pages), and the made-up and incomplete links of personal-links/links-that-don-t-work#replaced-removed-or-made-up; implement the device cookie in src/proxy.ts, the link's page and its action, and enough of the participant's page; verify they pass
- [x] 2.2 Write failing tests for personal-links/confirm-who-you-are#confirm-before-the-scripts-load and for sending the sign-in form without scripts; change `Referrer-Policy` to `same-origin`, with its test in tests/e2e/home.spec.ts; verify they pass, and that another site still gets no referrer
- [x] 2.3 Write failing tests for personal-links/one-device-per-link#open-on-a-second-device, #two-devices-confirm-at-the-same-time, #two-people-share-a-device and #signing-out-of-an-account; implement; verify they pass, and that the second fails without `device_hash is null`
- [x] 2.4 Write failing tests for personal-links/confirm-who-you-are#the-organizer-opens-a-person-s-link, #the-organizer-opens-a-used-link and #the-organizer-sends-the-confirmation-directly; implement; verify they pass, and that the last fails without the function's check
- [x] 2.5 Write failing tests for personal-links/links-opened-inside-another-app#opened-inside-instagram, #the-link-can-t-be-copied and #opened-in-a-phone-s-browser; implement; verify they pass

## 3. The participant's page

- [x] 3.1 Write failing tests for personal-links/the-participant-s-page#what-a-participant-sees, #who-has-joined-stays-private, #the-game-changed and #a-participant-sends-a-change (every action); implement; verify they pass
- [x] 3.2 Write failing tests for personal-links/links-that-don-t-work#another-person-s-page and personal-links/links-stay-private#what-the-server-answers; implement; verify they pass, and that the first fails without the device check

## 4. Send the links

- [x] 4.1 Write failing tests for games/the-game-s-page#where-each-link-stands, #nobody-or-everybody-has-joined and #only-the-organizer; implement; verify they pass
- [x] 4.2 Write failing tests for participants/send-each-person-their-link#share-from-a-phone, #copy-where-there-is-no-share-menu, #can-t-share-or-copy, #close-the-share-menu and #send-it-again; implement "Mandar link" and its action; verify they pass
- [x] 4.3 Write failing tests for participants/send-each-person-their-link#tap-send-twice, #the-connection-drops-after-sending, #send-a-link-that-was-replaced, #send-a-replaced-link-when-the-newer-one-was-used, #send-a-link-to-someone-removed and #send-a-link-to-someone-who-just-joined (made ready through the database, since the options come in 5.1); implement; verify they pass

## 5. New links and removing

- [x] 5.1 Write failing tests for personal-links/a-new-link-replaces-the-old-one#making-a-new-link, #somebody-else-used-the-link, #sent-to-the-wrong-chat, #a-link-never-marked-as-sent, #the-person-joined-meanwhile and #already-replaced-or-removed, personal-links/links-that-don-t-work#a-device-that-lost-its-access, and the replaced link of #replaced-removed-or-made-up; implement the options and `newLink`; verify they pass
- [x] 5.2 Change C2's tests that remove someone to go through the options, and write failing tests for participants/remove-a-person#remove-someone, #change-of-mind and #remove-someone-who-joined, and the removed person's link of personal-links/links-that-don-t-work#replaced-removed-or-made-up; implement; verify they pass, with #organizer-can-t-be-removed and #already-removed

## 6. Access and failures

- [x] 6.1 Extend the tests for games/only-the-organizer-can-open-a-game#changing-someone-else-s-game and #signed-out-device-sends-a-change with making a new link and marking one as sent; see them fail; implement what is missing; verify they pass, and that they fail with the policy removed and with `requireAccount()` removed
- [x] 6.2 Write failing tests for personal-links/failures-with-a-link#confirming-fails, #opening-a-link-fails (both pages), #tapping-yes-twice, #the-answer-is-lost-on-the-way and #a-browser-that-keeps-no-cookies, games/failures-with-a-game#making-a-new-link-fails, #the-connection-drops-while-saving and #the-connection-drops-while-creating, participants/send-each-person-their-link#saving-that-it-was-sent-fails, and personal-links/links-stay-private#a-failure-is-logged; implement; verify they pass
- [x] 6.3 Run the axe check on every new page, state and the options dialog, and check a 320 px wide screen and the size of every target; verify there are no violations

## 7. Finish

- [x] 7.1 Update docs/technical-design.md (how links are made, what a link shows, one kind of new link for now, the `Referrer-Policy` value, the `links` table, `LINKS_KEY`, and in Identity, `sessions` and "Who can see what" that a link's device has its own cookie and reads through functions), docs/product/capabilities.md (what C3, C10 and C15 hold, no stored phase) and docs/product/ux.md (join by link, phases); verify the links resolve
- [ ] 7.2 Run `harness check` and `harness test`, then the code review with the security reviewer, at most two rounds; resolve blocking findings, or bring what is left after the second to the maintainer; record all findings in records/join-by-link.yaml
- [ ] 7.3 Run the app against local Supabase and walk the design's Verification list by hand; record evidence
- [ ] 7.4 Compare the main screens with the approved prototype at phone and desktop sizes; record the result
- [ ] 7.5 Record what was learned, and archive the change with `openspec archive join-by-link`
