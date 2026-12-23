## Applicability

Applicable

## How to view

Open `prototype/index.html` in a browser. The panel on the left lists every screen and state. The phone
also works on its own: start at "Mis juegos", open the game, "Editar", change how long to keep it, or delete it. Its "today" is always
23 December 2026, so the dates match the scenarios. Choose "Computadora" for the large-screen layout.

## Coverage

| Scenario id | Where shown |
|---|---|
| data-retention/delete-a-game-when-its-time-ends#the-day-comes | Mis juegos, then Recién borrado without the notice; La dirección del juego; El link de Juan |
| data-retention/delete-a-game-when-its-time-ends#a-game-that-was-never-drawn | Not a screen |
| data-retention/delete-a-game-when-its-time-ends#a-shorter-month | Not a screen |
| data-retention/delete-a-game-when-its-time-ends#today-in-buenos-aires | Not a screen |
| data-retention/delete-a-game-when-its-time-ends#moving-the-delivery-date | Not a screen |
| data-retention/delete-a-game-when-its-time-ends#the-cleanup-missed-some-days | Not a screen |
| data-retention/delete-a-game-when-its-time-ends#only-the-games-whose-time-came | Not a screen |
| data-retention/show-when-a-game-will-be-deleted#where-the-date-is-shown | Mis juegos; El juego (Ana); La página de Juan |
| data-retention/show-when-a-game-will-be-deleted#the-date-moves | Editar, choose "1 mes" and "Guardar"; then El juego |
| data-retention/delete-a-game-now#before-the-draw | Editar, "Borrar el juego", then ¿Borrar el juego? |
| data-retention/delete-a-game-now#confirm | ¿Borrar el juego?, "Borrar el juego", then Recién borrado; El link de Juan |
| data-retention/delete-a-game-now#after-the-draw | Ya sorteado |
| data-retention/delete-a-game-now#change-your-mind | ¿Borrar el juego?, "Cancelar", then Editar |
| data-retention/delete-a-game-now#someone-is-using-the-game | El link de Juan |
| data-retention/delete-a-game-now#already-deleted-in-another-tab | Ya estaba borrado |
| data-retention/delete-a-game-now#someone-else-s-game | La dirección del juego; Ya estaba borrado |
| data-retention/delete-a-game-now#a-participant-or-a-signed-out-device | Not a screen: C1's sign-in page |
| data-retention/delete-a-game-now#room-for-another-game | Not a screen |
| data-retention/delete-a-game-now#confirm-before-the-scripts-load | Recién borrado |
| data-retention/nothing-remains-of-a-deleted-game#look-for-what-is-left | Not a screen |
| data-retention/nothing-remains-of-a-deleted-game#what-the-log-says | Not a screen |
| data-retention/delete-unused-accounts#a-year-without-use | Not a screen: C1's sign-in page |
| data-retention/delete-unused-accounts#used-within-the-year | Not a screen |
| data-retention/delete-unused-accounts#only-a-participant-s-page | Not a screen |
| data-retention/delete-unused-accounts#a-code-on-its-way | Not a screen: C1's screens |
| data-retention/delete-unused-accounts#an-account-with-a-game | Not a screen |
| data-retention/delete-unused-accounts#its-last-game-goes-the-same-day | Not a screen |
| data-retention/delete-unused-accounts#come-back-later | Recién borrado, without the notice |
| data-retention/delete-unused-accounts#what-my-account-says | Mi cuenta |
| data-retention/the-daily-cleanup#called-without-the-secret | Not a screen |
| data-retention/the-daily-cleanup#run-twice | Not a screen |
| data-retention/the-daily-cleanup#old-sign-in-data | Not a screen |
| data-retention/the-daily-cleanup#one-part-fails | Not a screen |
| data-retention/the-daily-cleanup#seen-while-the-game-is-deleted | Not a screen: El link de Juan |
| data-retention/the-daily-cleanup#changed-while-the-cleanup-runs | Not a screen |
| data-retention/failures-when-deleting-a-game#deleting-fails | No se pudo borrar |
| data-retention/failures-when-deleting-a-game#the-answer-is-lost | No se pudo borrar, then Ya estaba borrado |
| data-retention/failures-when-deleting-a-game#pressing-twice | Borrando, then Recién borrado |
| games/create-a-game#game-created | Not changed: earlier screens, with the new field |
| games/create-a-game#only-the-required-details | Not changed: earlier screens, with the new field |
| games/create-a-game#one-end-of-the-budget | Not changed: earlier screens, with the new field |
| games/create-a-game#organizer-who-doesn-t-play | Not changed: earlier screens, with the new field |
| games/create-a-game#missing-names | Not changed: earlier screens, with the new field |
| games/create-a-game#name-too-long | Not changed: earlier screens, with the new field |
| games/create-a-game#organizer-s-name-too-long | Not changed: earlier screens, with the new field |
| games/create-a-game#date-out-of-range | Not changed: earlier screens, with the new field |
| games/create-a-game#today-in-buenos-aires | Not changed: earlier screens, with the new field |
| games/create-a-game#budget-upside-down | Not changed: earlier screens, with the new field |
| games/create-a-game#budget-that-isn-t-a-whole-amount | Not changed: earlier screens, with the new field |
| games/create-a-game#too-many-games | Not changed: earlier screens, with the new field |
| games/create-a-game#games-created-at-the-same-time | Not changed: earlier screens, with the new field |
| games/create-a-game#how-long-to-keep-it | Crear un juego, choose "3 meses" and "Crear juego"; then El juego |
| games/create-a-game#a-time-that-isn-t-offered | Sin un tiempo de la lista |
| games/edit-the-game-s-details#change-the-details | Not changed: earlier screens, with the new field |
| games/edit-the-game-s-details#stop-playing | Not changed: earlier screens, with the new field |
| games/edit-the-game-s-details#invalid-change | Not changed: earlier screens, with the new field |
| games/edit-the-game-s-details#date-already-passed | Not changed: earlier screens, with the new field |
| games/edit-the-game-s-details#leave-without-saving | Not changed: earlier screens, with the new field |
| games/edit-the-game-s-details#edit-after-the-draw | Editar, ya sorteado |
| games/edit-the-game-s-details#stop-playing-from-an-open-form | Not changed: earlier screens, with the new field |
| games/edit-the-game-s-details#keep-it-for-less-time | Editar, choose "6 meses" and "Guardar"; then El juego |
| games/edit-the-game-s-details#a-time-that-already-passed | Un tiempo que ya pasó |
| games/edit-the-game-s-details#a-time-that-ends-tomorrow | Un tiempo que ya pasó |
| games/edit-the-game-s-details#edit-on-the-last-day | Not a screen: El juego |
| accounts/remember-the-device#reopen-the-app | Not changed: C1 screens |
| accounts/remember-the-device#back-after-months | Not changed: C1 screens |
| accounts/remember-the-device#unused-for-over-400-days | Not changed: C1 screens |
| accounts/remember-the-device#two-devices | Not changed: C1 screens |
| accounts/remember-the-device#signed-out-device-opens-my-games | Not changed: C1 screens |
| accounts/remember-the-device#signed-in-device-opens-sign-in | Not changed: C1 screens |
| personal-links/one-device-per-link#reopen-on-the-same-device | Not changed: C3 screens |
| personal-links/one-device-per-link#back-after-months | Not changed: C3 screens |
| personal-links/one-device-per-link#open-on-a-second-device | Not changed: C3 screens |
| personal-links/one-device-per-link#two-devices-confirm-at-the-same-time | Not changed: C3 screens |
| personal-links/one-device-per-link#two-people-share-a-device | Not changed: C3 screens |
| personal-links/one-device-per-link#signing-out-of-an-account | Not changed: C3 screens |
| personal-links/links-that-don-t-work#replaced-removed-or-made-up | El link de Juan |
| personal-links/links-that-don-t-work#a-device-that-lost-its-access | El link de Juan |
| personal-links/links-that-don-t-work#another-person-s-page | El link de Juan |

## States, sizes and accessibility

- **States:** empty (no games left), loading (deleting), error (a time that already passed, none chosen, deleting failed) and success.
- **Sizes:** all 19 states were checked at 375 and 320 px wide: nothing overflows, with a game's name of 60 characters, and every
  button and field is at least 44 × 44 px.
- **Keyboard:** everything is a link, a button or a native field.
- **Focus:** a new page puts it on its heading, and a refused form on the field with the problem.
- **Headings:** one `h1` per screen.
- **Screen readers:** the field's help and its problem are read with it. Notices are announced.
- **Contrast:** the same colours as C1 to C5. An automated check (axe, WCAG 2.2 AA) found nothing in any state.

## Tokens and components

- **Used as they are:** the tokens, header, buttons, notices, cards, the list to choose from, the forms and the error screens.
- **Changed:** the form of a game (how long to keep it, and "Borrar el juego" when editing); the game's facts and its card (when it is deleted); My
  account (the sentence about unused accounts); the words of the link that doesn't work.
- **New:** the page that asks before deleting.
- **Placeholders:** illustrations, as in C1. The game's page leaves out what doesn't change, such as each person's options.
