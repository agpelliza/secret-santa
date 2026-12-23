## Applicability

Applicable

## How to view

Open `prototype/index.html` in a browser. The panel on the left lists every screen and state.
The phone also works on its own: start at "Al volver, sin perfil" as Juan, or at "El juego" as
Ana, and write a profile, add wishes, mark someone or suggest who to separate. Choose "Computadora"
for the large-screen layout.

## Coverage

| Scenario id | Where shown |
|---|---|
| exclusions/suggest-who-to-separate#suggest-a-couple | Sin sugerencias, "Sugerir", then Pareja sugerida |
| exclusions/suggest-who-to-separate#suggest-yourself | Ana e Inés |
| exclusions/suggest-who-to-separate#names-that-take-e | Not a screen: Ana e Inés, with other names |
| exclusions/suggest-who-to-separate#separated-from-everyone | Not a screen: Pareja sugerida, with one more pair |
| exclusions/suggest-who-to-separate#take-a-suggestion-back | Pareja sugerida, "Quitar", then Sugerencia quitada |
| exclusions/suggest-who-to-separate#taken-back-in-another-tab | Not a screen: Sin sugerencias, with no notice |
| exclusions/suggest-who-to-separate#what-the-page-explains-to-the-organizer | Sin sugerencias |
| exclusions/suggest-who-to-separate#the-same-person-twice-or-nobody | La misma persona dos veces; Falta elegir una |
| exclusions/suggest-who-to-separate#already-suggested | Ya estaba sugerida |
| exclusions/suggest-who-to-separate#not-enough-people | Falta gente |
| exclusions/suggest-who-to-separate#someone-left-meanwhile | Alguien ya no juega |
| exclusions/choose-who-not-to-be-drawn-with#mark-someone | Sin marcar a nadie, "Guardar", then Elección guardada; Con alguien marcado por Juan |
| exclusions/choose-who-not-to-be-drawn-with#the-organizer-marks-someone | La de quien organiza (Ana), then Elección guardada in her game |
| exclusions/choose-who-not-to-be-drawn-with#see-a-suggestion | Con una sugerencia de Ana |
| exclusions/choose-who-not-to-be-drawn-with#remove-a-suggestion | Sugerencia quitada |
| exclusions/choose-who-not-to-be-drawn-with#suggested-after-choosing | Not a screen: Con alguien marcado por Juan, with "Lo sugirió Ana" beside Vale |
| exclusions/choose-who-not-to-be-drawn-with#suggested-while-choosing | Not a screen: Con una sugerencia de Ana, with Pedro marked too |
| exclusions/choose-who-not-to-be-drawn-with#taken-back-after-choosing | Not a screen: Con una sugerencia de Ana, without the label |
| exclusions/choose-who-not-to-be-drawn-with#what-the-page-explains | Sin marcar a nadie |
| exclusions/choose-who-not-to-be-drawn-with#everyone-marked | Todas las personas marcadas |
| exclusions/choose-who-not-to-be-drawn-with#nobody-else-yet | Todavía no hay nadie más |
| exclusions/choose-who-not-to-be-drawn-with#the-list-changed-meanwhile | Not a screen: Con alguien marcado por Juan, with the new list |
| exclusions/choose-who-not-to-be-drawn-with#the-only-one-unmarked-left-meanwhile | Todas las personas marcadas |
| exclusions/choose-who-not-to-be-drawn-with#everybody-left-meanwhile | Todavía no hay nadie más |
| exclusions/choose-who-not-to-be-drawn-with#everyone-left-is-marked | Not a screen: Todas las personas marcadas, without the error |
| exclusions/choices-are-private#nobody-else-sees-a-choice | Not a screen: each person's Al volver, El juego and Pareja sugerida |
| exclusions/choices-are-private#a-suggestion-stays-with-those-it-names | Not a screen: Al volver; Sin marcar a nadie |
| exclusions/choices-are-private#a-new-link-doesn-t-show-the-choice | Con un link nuevo |
| exclusions/choices-are-private#a-new-link-when-nothing-was-saved | Con un link nuevo |
| exclusions/choices-are-private#choose-again-with-a-new-link | Not a screen: Sin marcar a nadie, with Vale marked |
| exclusions/choices-are-private#a-refused-choice-with-a-new-link | Todas las personas marcadas, with the note of Con un link nuevo |
| exclusions/choices-are-private#opening-someone-else-s-choice | El link dejó de funcionar; for the account, C2's not-found page |
| exclusions/choices-are-private#choosing-for-someone-else | Not a screen |
| exclusions/choices-are-private#another-game-s-people | Not a screen |
| exclusions/exclusions-follow-the-people#remove-someone-excluded | Not a screen: Sin marcar a nadie; Sin sugerencias |
| exclusions/exclusions-follow-the-people#the-organizer-stops-playing | Ana no juega; for the rest, not a screen |
| exclusions/exclusions-follow-the-people#a-suggestion-not-shown-while-the-organizer-didn-t-play | Not a screen: Con una sugerencia de Ana, with Pedro marked too |
| exclusions/exclusions-follow-the-people#the-organizer-stops-playing-while-someone-chooses | Not a screen: Con alguien marcado por Juan, with Ana marked too |
| exclusions/exclusions-follow-the-people#a-new-link-while-the-organizer-doesn-t-play | Not a screen: Con un link nuevo, with Pedro marked |
| exclusions/failures-with-exclusions#saving-a-choice-fails | No se pudo guardar, in both groups |
| exclusions/failures-with-exclusions#opening-the-choice-fails | Algo salió mal al abrir |
| exclusions/failures-with-exclusions#the-connection-drops-while-choosing | No se pudo guardar, then Elección guardada |
| exclusions/failures-with-exclusions#what-the-log-says-about-a-choice | Not a screen |
| exclusions/failures-with-exclusions#losing-access-while-choosing | El link dejó de funcionar; for Ana, C1's email step |
| games/the-game-s-page#fewer-than-three-people | Not changed: El juego, with fewer people |
| games/the-game-s-page#enough-people | El juego |
| games/the-game-s-page#reopen-a-game | Not a screen: El juego |
| games/the-game-s-page#where-each-link-stands | El juego |
| games/the-game-s-page#nobody-or-everybody-has-joined | Not changed: C3's page |
| games/the-game-s-page#only-the-organizer | Not changed: C3's page |
| games/the-game-s-page#ways-into-profiles-and-exclusions | El juego |
| participants/remove-a-person#remove-someone | Opciones de una persona, "Quitar del juego" |
| participants/remove-a-person#change-of-mind | Opciones de una persona, "Cancelar" or Escape |
| participants/remove-a-person#remove-someone-who-joined | Opciones de una persona; for the person, El link dejó de funcionar |
| participants/remove-a-person#organizer-can-t-be-removed | El juego: Ana has no options |
| participants/remove-a-person#already-removed | Not a screen: the list without the person |
| personal-links/the-participant-s-page#what-a-participant-sees | Al volver, sin perfil |
| personal-links/the-participant-s-page#who-has-joined-stays-private | Al volver, sin perfil |
| personal-links/the-participant-s-page#the-game-changed | Not a screen: Al volver |
| personal-links/the-participant-s-page#a-participant-sends-a-change | Not a screen: C1's email step |
| personal-links/the-participant-s-page#what-a-participant-can-do | Al volver, sin perfil; Con perfil |
| profiles/write-a-profile#write-it | Escribir sobre vos: Vacío, "Guardar", then Texto guardado |
| profiles/write-a-profile#the-organizer-writes-theirs | El de quien organiza (Ana) |
| profiles/write-a-profile#change-it-and-clear-it | Con lo que ya había; for the others, No escribió nada |
| profiles/write-a-profile#cleaning-the-text | Not a screen: Solo texto |
| profiles/write-a-profile#text-too-long | Texto demasiado largo |
| profiles/write-a-profile#who-will-read-it | Escribir sobre vos: Vacío; Un deseo: Nuevo |
| profiles/add-wishes#add-a-wish | Un deseo: Nuevo, "Guardar", then Deseo guardado |
| profiles/add-wishes#add-another-after-going-back | Not a screen: Un deseo: Nuevo, twice |
| profiles/add-wishes#only-a-title | Con 20 deseos: titles alone |
| profiles/add-wishes#change-a-wish | Cambiar uno |
| profiles/add-wishes#delete-a-wish | Cambiar uno, "Borrar deseo", then Deseo borrado |
| profiles/add-wishes#wish-without-a-title | Sin título |
| profiles/add-wishes#wish-too-long | Un deseo: Demasiado largo |
| profiles/add-wishes#too-many-wishes | Ya hay 20; Con 20 deseos |
| profiles/add-wishes#deleted-in-another-tab | Not a screen: Cambiar uno, then Deseo guardado |
| profiles/add-wishes#open-a-deleted-wish | Not a screen: Tu perfil, without the wish |
| profiles/add-wishes#deleted-twice | Deseo borrado |
| profiles/see-a-person-s-profile#a-participant-opens-someone-s-profile | El perfil de otra persona: Con texto y deseos |
| profiles/see-a-person-s-profile#the-organizer-opens-someone-s-profile | El perfil de otra persona: Con texto y deseos |
| profiles/see-a-person-s-profile#someone-who-wrote-nothing | No escribió nada |
| profiles/see-a-person-s-profile#nothing-is-shown-as-pending | Al volver, sin perfil; El juego |
| profiles/see-a-person-s-profile#an-organizer-who-doesn-t-play | Quien organiza no juega; Ana no juega |
| profiles/see-a-person-s-profile#stop-playing-and-play-again | Not a screen: El de quien organiza (Ana) |
| profiles/see-a-person-s-profile#someone-who-just-left | Not a screen: Al volver, without the person |
| profiles/see-a-person-s-profile#stop-playing-with-the-form-open | Not a screen: Ana no juega |
| profiles/text-people-write-is-shown-as-text#markup-in-a-profile | Con código adentro |
| profiles/text-people-write-is-shown-as-text#a-web-address | El perfil de otra persona: Con texto y deseos |
| profiles/text-people-write-is-shown-as-text#brackets-and-quotes-around-an-address | Not a screen: El perfil de otra persona: Con texto y deseos |
| profiles/text-people-write-is-shown-as-text#not-a-web-address | Con código adentro |
| profiles/text-people-write-is-shown-as-text#a-long-word | Palabras y nombre largos |
| profiles/only-yourself-can-write-your-profile#writing-someone-else-s-profile | Not a screen |
| profiles/only-yourself-can-write-your-profile#reading-another-game-s-profiles | El link dejó de funcionar; for the account, C2's not-found page |
| profiles/only-yourself-can-write-your-profile#another-game-s-person-from-one-s-own-page | Not a screen: Al volver |
| profiles/only-yourself-can-write-your-profile#one-organizer-with-two-games | Not a screen: El juego |
| profiles/only-yourself-can-write-your-profile#pages-with-a-profile-stay-private | Not a screen |
| profiles/only-yourself-can-write-your-profile#a-device-that-was-replaced | El link dejó de funcionar |
| profiles/only-yourself-can-write-your-profile#a-signed-out-organizer | Not a screen: C1's email step |
| profiles/failures-with-a-profile#saving-fails | Escribir sobre vos: No se pudo guardar; Un deseo: No se pudo guardar, No se pudo borrar |
| profiles/failures-with-a-profile#the-answer-is-lost-while-adding-a-wish | Un deseo: No se pudo guardar, then Deseo guardado |
| profiles/failures-with-a-profile#pressing-save-twice | Un deseo: Guardando (cargando) |
| profiles/failures-with-a-profile#opening-a-profile-fails | Algo salió mal al abrir |
| profiles/failures-with-a-profile#what-the-log-says | Not a screen |

## States, sizes and accessibility

- **States:** empty (no profile, nobody else, too few people), loading (saving, deleting,
  suggesting, taking back), error (each form, and opening a page) and success.
- **Sizes:** all 63 states were checked at 375 and 320 px wide: nothing overflows, with names of
  40 characters and words of 80, and every button and field is at least 44 × 44 px. Web addresses
  inside a text are as tall as its lines, which WCAG 2.2 AA allows.
- **Keyboard:** everything is a link, a button or a native field. The two lists in "A quiénes
  separar" are native selects, which open the phone's own picker.
- **Focus:** a new page puts it on its heading, a refused form on the first field that is wrong.
- **Headings:** one `h1` per screen, the person's name on a profile.
- **Screen readers:** "Editar" and "Quitar" name the wish or the pair. Errors are tied to their
  fields, and results are announced.
- **Contrast:** the same colours as C1 to C3, which meet WCAG AA. Links inside a text are
  underlined, never colour alone.

## Tokens and components

- **Used as they are:** the tokens, header, buttons, notice, text field, error screen, empty state
  and the options dialog.
- **Changed:** a person's name in both lists opens their page. The options' words about removing.
- **New:** the rows that lead to other pages, a wish, a text with web addresses, the checklist with
  its label for a suggestion, and the pair of selects.
- **Placeholders:** illustrations, as in C1.
