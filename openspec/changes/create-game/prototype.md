## Applicability

Applicable

## How to view

Open `prototype/index.html` in a browser. The panel on the left lists every screen and
state. The phone also works on its own: start at "Mis juegos, vacío", create a game, add
people, remove them and edit it. Choose "Computadora" for the large-screen layout.

## Coverage

| Scenario id | Where shown |
|---|---|
| games/create-a-game#game-created | Formulario completo, "Crear juego", then Recién creado, sin nadie más |
| games/create-a-game#only-the-required-details | Sin presupuesto |
| games/create-a-game#one-end-of-the-budget | Presupuesto, solo hasta; Presupuesto, solo desde |
| games/create-a-game#organizer-who-doesn-t-play | Recién creado, organiza y no juega; later, Organiza y no juega |
| games/create-a-game#missing-names | Faltan los nombres |
| games/create-a-game#name-too-long | Crear un juego: Nombre muy largo |
| games/create-a-game#organizer-s-name-too-long | Type a long "Tu nombre" in the form; the error looks like Nombre muy largo |
| games/create-a-game#date-out-of-range | Fecha fuera de rango |
| games/create-a-game#today-in-buenos-aires | Not a screen: lands on Recién creado, sin nadie más |
| games/create-a-game#budget-upside-down | Presupuesto al revés |
| games/create-a-game#budget-that-isn-t-a-whole-amount | Presupuesto que no es un monto |
| games/create-a-game#too-many-games | Ya hay 20 juegos |
| games/create-a-game#games-created-at-the-same-time | Not a screen: the refused ones show Ya hay 20 juegos |
| games/the-game-s-page#fewer-than-three-people | Faltan personas |
| games/the-game-s-page#enough-people | Con gente suficiente |
| games/the-game-s-page#reopen-a-game | Mis juegos, con juegos, then tap a game |
| games/edit-the-game-s-details#change-the-details | Formulario con los datos, "Guardar" |
| games/edit-the-game-s-details#stop-playing | Formulario con los datos: turn off "Yo también participo", "Guardar" |
| games/edit-the-game-s-details#invalid-change | Editar el juego: Sin nombre |
| games/edit-the-game-s-details#date-already-passed | Mis juegos, con juegos: open "Cumple de la abuela", "Editar", "Guardar" |
| games/edit-the-game-s-details#leave-without-saving | Formulario con los datos, back button |
| games/only-the-organizer-can-open-a-game#someone-else-s-game | Juego de otra persona, o que no existe |
| games/only-the-organizer-can-open-a-game#changing-someone-else-s-game | Juego de otra persona, o que no existe |
| games/only-the-organizer-can-open-a-game#signed-out-device-opens-a-game | Not a screen: C1's email step |
| games/only-the-organizer-can-open-a-game#signed-out-device-sends-a-change | Not a screen: C1's email step |
| games/failures-with-a-game#creating-fails | No se pudo crear; No se pudo guardar when editing |
| games/failures-with-a-game#adding-people-fails | No se pudo agregar |
| games/failures-with-a-game#removing-someone-fails | No se pudo quitar |
| games/failures-with-a-game#opening-a-game-fails | Algo salió mal al abrir el juego |
| games/failures-with-a-game#pressing-create-twice | Creando (cargando); also Guardando, Agregando and Quitando |
| participants/add-people#add-one-person | Agregar personas: Vacío, write a name, "Agregar" |
| participants/add-people#paste-a-list | Lista pegada, "Agregar", then Personas agregadas |
| participants/add-people#numbered-or-bulleted-list | Lista con viñetas y números |
| participants/add-people#list-written-as-a-sentence | Lista escrita como una frase |
| participants/add-people#list-from-a-spreadsheet | Lista de una planilla |
| participants/add-people#list-too-long | La lista es demasiado larga |
| participants/add-people#list-with-emails | Lista con emails |
| participants/add-people#nothing-to-add | Sin nombres |
| participants/add-people#person-s-name-too-long | Agregar personas: Nombre muy largo |
| participants/add-people#names-shown-as-text | 50 personas y nombres largos |
| participants/no-repeated-names#someone-already-in-the-game | Lista con un repetido, then Agregadas, con un repetido |
| participants/no-repeated-names#repeated-within-the-list | Write "Vale, Pablo, VALE" in Agregar personas |
| participants/no-repeated-names#only-repeated-names | Solo repetidos |
| participants/no-repeated-names#organizer-takes-a-used-name | Tu nombre ya está usado |
| participants/no-repeated-names#same-name-in-two-games | Not a screen: Personas agregadas |
| participants/limit-of-people#list-over-the-limit | La lista pasa el límite |
| participants/limit-of-people#game-already-full | El juego está lleno |
| participants/limit-of-people#lists-sent-at-the-same-time | Not a screen: the refused ones show El juego está lleno |
| participants/remove-a-person#remove-someone | Con gente suficiente, "Quitar a Juan", then Persona quitada |
| participants/remove-a-person#organizer-can-t-be-removed | Con gente suficiente: Ana has no remove button |
| participants/remove-a-person#already-removed | Not a screen: the list without Juan, and no notice |
| accounts/my-games#no-games | Mis juegos, vacío |
| accounts/my-games#games-in-order | Mis juegos, con juegos |
| accounts/my-games#games-on-the-same-day | Not a screen: Mis juegos, con juegos, in that order |
| accounts/my-games#only-my-games | Mis juegos, vacío |
| localization/dates-money-and-plurals#date-and-budget | Con gente suficiente (with a date a month away) |
| localization/dates-money-and-plurals#one-person | Recién creado, sin nadie más |
| localization/dates-money-and-plurals#device-in-another-time-zone | Not a screen: Con gente suficiente |

## States, sizes and accessibility

- **States:** empty (My games, a new game, both forms), loading (every button that
  saves), error (each rule, each limit, saving and opening failures) and success (people
  added or removed).
- **Sizes:** every state was checked at 375 and 320 px wide: nothing overflows, even with
  names of 40 characters, and every target is at least 44 × 44 px. Large screens keep the
  same column, at most 440 px wide and centered.
- **Keyboard:** every action is a button, a link or a form. Focus moves to the new
  screen's heading, to the first field with an error, or, after removing someone, to the
  heading above the list.
- **Headings:** one `h1` per screen: the game's name, the form's title or "Mis juegos".
  How many people play is an `h2`.
- **Screen readers:** errors are announced and tied to their field; both ends of the
  budget share one error; each remove button names the person; what the list will add is
  a polite status.
- **Contrast:** the same colours as C1, which meet WCAG AA. Errors are text as well as
  colour.

## Tokens and components

- **Used as they are:** C1's tokens, header, buttons, text field, notice, empty state,
  error screen and not-found page.
- **Changed:** the header gets an optional link on its right ("Editar"), and long titles
  wrap.
- **New:** a multi-line field, a checkbox row, the budget's pair of fields under one
  legend and one error, a game's card in My games, and a person's row. None of C1's
  components covers them.
- **Placeholders:** illustrations, as in C1.
