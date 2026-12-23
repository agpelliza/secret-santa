## Applicability

Applicable

## How to view

Open `prototype/index.html` in a browser. The panel on the left lists every screen and state. The phone
also works on its own: start at "Listo para sortear" as Ana, draw, and see who she gives to; at "Varias
personas" for a draw that can't be done, and decide with her list; or at "Sorteado, sin ver" as Juan. Choose
"Computadora" for the large-screen layout.

## Coverage

| Scenario id | Where shown |
|---|---|
| draw/run-the-draw#draw-a-game | ¿Sorteamos?: Falta que entren 2, "Sortear", then Recién sorteado |
| draw/run-the-draw#what-the-page-says-first | Falta que entren 2 |
| draw/run-the-draw#everyone-has-joined | ¿Sorteamos?: Ya entraron todas |
| draw/run-the-draw#three-people-play | Al volver otro día |
| draw/run-the-draw#one-person-hasn-t-joined | ¿Sorteamos?: Falta que entre 1 |
| draw/run-the-draw#not-enough-people-yet | Falta gente |
| draw/run-the-draw#someone-left-before-drawing | Falta gente |
| draw/run-the-draw#an-organizer-who-doesn-t-play | El juego, ya sorteado: Ana no juega |
| draw/run-the-draw#kept-apart | Not a screen |
| draw/run-the-draw#a-choice-made-with-an-earlier-link-counts | Not a screen |
| draw/run-the-draw#chance-decides | Not a screen |
| draw/run-the-draw#drawn-at-the-same-time | Not a screen: Recién sorteado |
| draw/run-the-draw#drawn-in-another-tab | Not a screen: Recién sorteado, without the notice |
| draw/run-the-draw#going-back-after-drawing | Not a screen: Recién sorteado, without the notice |
| draw/run-the-draw#after-the-delivery-date | Not a screen: Recién sorteado |
| draw/say-when-the-draw-can-t-be-done#one-person-is-left-with-nobody | Una persona queda sin nadie |
| draw/say-when-the-draw-can-t-be-done#several-people-could-be-left-with-nobody | Varias personas |
| draw/say-when-the-draw-can-t-be-done#it-still-can-t-be-done | Todavía no se puede |
| draw/say-when-the-draw-can-t-be-done#someone-named-was-removed | Not a screen: Todavía no se puede, without the names |
| draw/say-when-the-draw-can-t-be-done#several-were-named | Al volver otro día; Queda uno de los nombrados |
| draw/say-when-the-draw-can-t-be-done#a-removed-suggestion | Alcanza con sus sugerencias |
| draw/say-when-the-draw-can-t-be-done#the-suggestions-are-enough-without-the-organizer-s-own-choice | Alcanza con sus sugerencias |
| draw/say-when-the-draw-can-t-be-done#a-large-group-kept-apart | Not a screen: Varias personas, with 6 names |
| draw/say-when-the-draw-can-t-be-done#the-organizer-is-one-of-them | Quien organiza es una |
| draw/say-when-the-draw-can-t-be-done#the-organizer-made-it-impossible | Alcanza con lo de Ana |
| draw/say-when-the-draw-can-t-be-done#made-impossible-on-purpose | Not a screen: Una persona queda sin nadie, with the cause of Alcanza con lo de Ana |
| draw/say-when-the-draw-can-t-be-done#trying-again-to-find-out | Not a screen: Todavía no se puede |
| draw/say-when-the-draw-can-t-be-done#a-game-arranged-to-ask-about-two-people | Not a screen: Todavía no se puede; Recién sorteado |
| draw/say-when-the-draw-can-t-be-done#nothing-says-who-chose | Not a screen: Varias personas |
| draw/say-when-the-draw-can-t-be-done#ask-them-to-review-it | Varias personas, "Mandar mensaje"; Mensaje copiado; Mensaje para copiar a mano |
| draw/say-when-the-draw-can-t-be-done#draw-once-it-was-reviewed | Not a screen: Varias personas, "Probar de nuevo", then Recién sorteado |
| draw/say-when-the-draw-can-t-be-done#no-hint-before-trying | Not a screen: Listo para sortear; Falta que entren 2; Lista vacía |
| draw/draw-with-the-organizer-s-own-list#decide-alone | Lista vacía, "Sortear con mi lista", then Con su propia lista |
| draw/draw-with-the-organizer-s-own-list#only-the-list-counts | Not a screen: Con parejas |
| draw/draw-with-the-organizer-s-own-list#change-the-list-on-the-way | Con parejas, "Cambiar la lista", then back |
| draw/draw-with-the-organizer-s-own-list#the-list-changed-in-another-tab | Not a screen: Recién sorteado |
| draw/draw-with-the-organizer-s-own-list#before-an-ordinary-draw-was-tried | Falta que entren 2 |
| draw/draw-with-the-organizer-s-own-list#come-back-another-day | Al volver otro día |
| draw/draw-with-the-organizer-s-own-list#come-back-with-no-names-stored | Al volver, sin nombres |
| draw/draw-with-the-organizer-s-own-list#the-list-can-t-be-done-either | Tampoco se puede con la lista |
| draw/draw-with-the-organizer-s-own-list#everyone-is-told | Con su propia lista; for Juan, Con la lista de Ana |
| draw/draw-with-the-organizer-s-own-list#the-list-stays-with-those-it-names | Con la lista de Ana |
| draw/draw-with-the-organizer-s-own-list#nothing-to-tell-after-an-ordinary-draw | Sorteado, sin ver |
| draw/reveal-who-you-give-to#reveal-it | Sorteado, sin ver, "Ver a quién le regalás", then Ve a quién le regala |
| draw/reveal-who-you-give-to#the-organizer-reveals-theirs | El juego, ya sorteado: Ve a quién le regala |
| draw/reveal-who-you-give-to#open-their-profile | Ve a quién le regala, "Ver su perfil"; then C4's page |
| draw/reveal-who-you-give-to#hide-it | Ve a quién le regala, "Ocultar" |
| draw/reveal-who-you-give-to#reveal-before-the-scripts-load | Not a screen: Ve a quién le regala; Sorteado, sin ver |
| draw/reveal-who-you-give-to#nothing-is-sent-before-the-tap | Sorteado, sin ver |
| draw/reveal-who-you-give-to#join-after-the-draw | C3's question, then Sorteado, sin ver |
| draw/reveal-who-you-give-to#the-organizer-s-new-name | Not a screen: Ve a quién le regala |
| draw/nobody-sees-anyone-else-s#the-organizer-opens-everything | Recién sorteado; Opciones de una persona |
| draw/nobody-sees-anyone-else-s#asking-for-someone-else-s | Not a screen |
| draw/nobody-sees-anyone-else-s#another-account-draws | C2's not-found page; C1's email step |
| draw/nobody-sees-anyone-else-s#who-has-looked-stays-private | Not a screen |
| draw/nobody-sees-anyone-else-s#what-the-log-says-about-a-draw | Not a screen |
| draw/a-new-link-after-the-draw#a-lost-phone | Ya se vio con otro link; Ya se vio, y lo ve; El link dejó de funcionar |
| draw/a-new-link-after-the-draw#somebody-looked-before-the-person-joined | Ya se vio con otro link |
| draw/a-new-link-after-the-draw#not-seen-yet | Sorteado, sin ver; Ve a quién le regala |
| draw/a-new-link-after-the-draw#a-second-new-link | Ya se vio con otro link |
| draw/a-new-link-after-the-draw#somebody-looked-with-a-link-in-between | Ya se vio con 2 links |
| draw/tell-everyone#send-the-news | Recién sorteado, "Avisarles a todos", then Aviso copiado |
| draw/tell-everyone#send-the-news-after-deciding-alone | Con su propia lista, "Avisarles a todos" |
| draw/tell-everyone#close-the-share-menu | Not a screen: Recién sorteado |
| draw/tell-everyone#someone-who-hasn-t-joined | El juego, ya sorteado: Vale's row |
| draw/failures-with-the-draw#drawing-fails | No se pudo sortear, in both groups |
| draw/failures-with-the-draw#the-answer-is-lost-while-drawing | No se pudo sortear, then the drawn game |
| draw/failures-with-the-draw#revealing-fails | No se pudo ver |
| draw/failures-with-the-draw#pressing-draw-twice | Sorteando (cargando) |
| draw/failures-with-the-draw#opening-the-draw-fails | Algo salió mal al abrir |
| draw/failures-with-the-draw#losing-access | El link dejó de funcionar; for Ana, C1's email step |
| exclusions/suggest-who-to-separate#suggest-a-couple | Not changed: C4's screens |
| exclusions/suggest-who-to-separate#suggest-yourself | Not changed: C4's screens |
| exclusions/suggest-who-to-separate#names-that-take-e | Not changed: C4's screens |
| exclusions/suggest-who-to-separate#separated-from-everyone | Not changed: C4's screens |
| exclusions/suggest-who-to-separate#take-a-suggestion-back | Not changed: C4's screens |
| exclusions/suggest-who-to-separate#taken-back-in-another-tab | Not changed: C4's screens |
| exclusions/suggest-who-to-separate#what-the-page-explains-to-the-organizer | Not changed: C4's screens |
| exclusions/suggest-who-to-separate#the-same-person-twice-or-nobody | Not changed: C4's screens |
| exclusions/suggest-who-to-separate#already-suggested | Not changed: C4's screens |
| exclusions/suggest-who-to-separate#not-enough-people | Not changed: C4's screens |
| exclusions/suggest-who-to-separate#someone-left-meanwhile | Not changed: C4's screens |
| exclusions/suggest-who-to-separate#opened-to-decide-alone | Cambiar la lista |
| exclusions/choose-who-not-to-be-drawn-with#mark-someone | Not changed: C4's screens |
| exclusions/choose-who-not-to-be-drawn-with#the-organizer-marks-someone | Not changed: C4's screens |
| exclusions/choose-who-not-to-be-drawn-with#see-a-suggestion | Not changed: C4's screens |
| exclusions/choose-who-not-to-be-drawn-with#remove-a-suggestion | Not changed: C4's screens |
| exclusions/choose-who-not-to-be-drawn-with#suggested-after-choosing | Not changed: C4's screens |
| exclusions/choose-who-not-to-be-drawn-with#suggested-while-choosing | Not changed: C4's screens |
| exclusions/choose-who-not-to-be-drawn-with#taken-back-after-choosing | Not changed: C4's screens |
| exclusions/choose-who-not-to-be-drawn-with#what-the-page-explains | Lo que ahora explica |
| exclusions/choose-who-not-to-be-drawn-with#everyone-marked | Not changed: C4's screens |
| exclusions/choose-who-not-to-be-drawn-with#nobody-else-yet | Not changed: C4's screens |
| exclusions/choose-who-not-to-be-drawn-with#the-list-changed-meanwhile | Not changed: C4's screens |
| exclusions/choose-who-not-to-be-drawn-with#the-only-one-unmarked-left-meanwhile | Not changed: C4's screens |
| exclusions/choose-who-not-to-be-drawn-with#everybody-left-meanwhile | Not changed: C4's screens |
| exclusions/choose-who-not-to-be-drawn-with#everyone-left-is-marked | Not changed: C4's screens |
| exclusions/choices-are-private#nobody-else-sees-a-choice | Not changed: C4's screens |
| exclusions/choices-are-private#a-suggestion-stays-with-those-it-names | Not changed: C4's screens |
| exclusions/choices-are-private#a-new-link-doesn-t-show-the-choice | Not changed: C4's screens |
| exclusions/choices-are-private#a-new-link-when-nothing-was-saved | Not changed: C4's screens |
| exclusions/choices-are-private#choose-again-with-a-new-link | Not changed: C4's screens |
| exclusions/choices-are-private#a-refused-choice-with-a-new-link | Not changed: C4's screens |
| exclusions/choices-are-private#opening-someone-else-s-choice | Not changed: C4's screens |
| exclusions/choices-are-private#choosing-for-someone-else | Not changed: C4's screens |
| exclusions/choices-are-private#another-game-s-people | Not changed: C4's screens |
| exclusions/exclusions-close-with-the-draw#choosing-after-the-draw | Quiso cambiar su elección |
| exclusions/exclusions-close-with-the-draw#the-organizer-chooses-or-suggests-after-the-draw | Quiso cambiar algo |
| exclusions/exclusions-close-with-the-draw#choosing-while-the-draw-runs | Not a screen |
| games/the-game-s-page#fewer-than-three-people | Falta gente |
| games/the-game-s-page#enough-people | Listo para sortear |
| games/the-game-s-page#reopen-a-game | Not changed: C2 and C3's screens |
| games/the-game-s-page#where-each-link-stands | Not changed: C2 and C3's screens |
| games/the-game-s-page#nobody-or-everybody-has-joined | Not changed: C2 and C3's screens |
| games/the-game-s-page#only-the-organizer | Not changed: C2 and C3's screens |
| games/the-game-s-page#ways-into-profiles-and-exclusions | Listo para sortear |
| games/the-game-s-page#ready-to-draw | Falta gente, then Listo para sortear |
| games/the-game-s-page#after-the-draw | Recién sorteado |
| games/edit-the-game-s-details#change-the-details | Not changed: C2 and C3's screens |
| games/edit-the-game-s-details#stop-playing | Not changed: C2 and C3's screens |
| games/edit-the-game-s-details#invalid-change | Not changed: C2 and C3's screens |
| games/edit-the-game-s-details#date-already-passed | Not changed: C2 and C3's screens |
| games/edit-the-game-s-details#leave-without-saving | Not changed: C2 and C3's screens |
| games/edit-the-game-s-details#edit-after-the-draw | Editar el juego |
| games/edit-the-game-s-details#stop-playing-from-an-open-form | Editar: quiso dejar de jugar |
| participants/the-list-closes-with-the-draw#after-the-draw | Recién sorteado; Opciones de una persona |
| participants/the-list-closes-with-the-draw#adding-from-an-open-page | Quiso cambiar algo |
| participants/the-list-closes-with-the-draw#removing-from-an-open-page | Quiso cambiar algo |
| participants/the-list-closes-with-the-draw#removing-and-drawing-at-the-same-time | Not a screen |
| participants/the-list-closes-with-the-draw#opening-the-page-to-add-people | Quiso cambiar algo |
| personal-links/a-new-link-replaces-the-old-one#somebody-else-used-the-link | Not changed: C3's screens |
| personal-links/a-new-link-replaces-the-old-one#making-a-new-link | Not changed: C3's screens |
| personal-links/a-new-link-replaces-the-old-one#sent-to-the-wrong-chat | Not changed: C3's screens |
| personal-links/a-new-link-replaces-the-old-one#a-link-never-marked-as-sent | Not changed: C3's screens |
| personal-links/a-new-link-replaces-the-old-one#the-person-joined-meanwhile | Not changed: C3's screens |
| personal-links/a-new-link-replaces-the-old-one#already-replaced-or-removed | Not changed: C3's screens |
| personal-links/a-new-link-replaces-the-old-one#a-new-link-once-the-game-is-drawn | Opciones de una persona |
| personal-links/the-participant-s-page#what-a-participant-sees | Antes del sorteo |
| personal-links/the-participant-s-page#who-has-joined-stays-private | Not changed: C3's screens |
| personal-links/the-participant-s-page#the-game-changed | Not changed: C3's screens |
| personal-links/the-participant-s-page#a-participant-sends-a-change | Not changed: C3's screens |
| personal-links/the-participant-s-page#what-a-participant-can-do | Antes del sorteo |
| personal-links/the-participant-s-page#the-game-was-drawn | Sorteado, sin ver |

## States, sizes and accessibility

- **States:** empty (too few people, an empty list), loading (drawing, revealing), error (it can't be done, with each
  person's choices or with the list; a failure on each page) and success.
- **Sizes:** all 51 states were checked at 375 and 320 px wide: nothing overflows, with names of 40 characters, and every
  button and field is at least 44 × 44 px.
- **Keyboard:** everything is a link, a button or a native field.
- **Focus:** a new page puts it on its heading. Revealing moves it to the name, and hiding back to the button.
- **Headings:** one `h1` per screen; the name revealed is an `h2`.
- **Screen readers:** the name isn't in the page until the tap. A refusal and a failure are announced.
- **Contrast:** the same colours as C1 to C4. An automated check (axe, WCAG 2.2 AA) found nothing in any state.

## Tokens and components

- **Used as they are:** the tokens, header, buttons, notice, rows that lead to other pages, pairs, the field with a
  message to copy, the options dialog, the forms and the error screens.
- **Changed:** the game's page and the participant's page once drawn; the options' words about a new link; the sentence
  added where people choose; the edit form without "Yo también participo".
- **New:** the card that hides and shows who a person gives to.
- **Placeholders:** illustrations, as in C1. The celebration that docs/product/ux.md describes for the draw and the reveal waits
  until after the MVP.
