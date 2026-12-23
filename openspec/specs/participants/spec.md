# participants Specification

## Purpose
Keeps the list of people in a game: adding them one at a time or from a pasted list,
and removing them, storing only the name the organizer writes for each one.

## Requirements

### Requirement: Add people
The organizer SHALL be able to add people by writing one name, or a list of names, in a
single field of up to 20.000 characters. The app SHALL read the list this way, in order:
1. Invisible characters (Unicode's control and format characters) are ignored. Tabs and
   other white space count as spaces, except new lines.
2. Commas, semicolons and new lines separate names. So does "y" between spaces, in
   either case, and "e" between spaces when the next word starts with "i", "í" or "hi",
   as in "Juan e Inés".
3. In a part that has an email, the characters `<>()[]"` count as spaces. An email is any
   word with text on both sides of an "@". Emails are left out and not stored, so a part
   with only an email adds nobody.
4. List marks at the start of a name are left out: any run of "-", "–", "—", "•", "*" and
   "·", or a number followed by "." or ")". So are the joining words that a comma or a new
   line leaves loose: a "y" at the start, in either case, a small "y" at the end, and an
   "e" at the start when the next word begins with "i", "í" or "hi".
5. Spaces around a name are ignored, and repeated spaces inside it count as one.

Before anything is added, the app SHALL show who it is going to add: how many people and
their names, without the repeated ones, updated as the person types. While the list can't
be added as it is, whatever the reason, it SHALL show no such preview; tapping "Agregar"
says why.

Each name SHALL have up to 40 characters. If the list has no names, has one that is too
long, or is too long itself, the app SHALL say so, add nobody and keep the list in the
field.

#### Scenario: Add one person
- **WHEN** an organizer writes "Juan" and taps "Agregar"
- **THEN** the game's page opens with Juan in the list and shows "Agregamos a 1 persona."

#### Scenario: Paste a list
- **WHEN** an organizer pastes "Pedro, Pablo; Vale y Bill" and, on a new line, "María José"
- **THEN** before adding, the app shows "Vamos a agregar a 5 personas: Pedro, Pablo, Vale, Bill y María José.", and tapping "Agregar" adds those 5, in that order

#### Scenario: Numbered or bulleted list
- **WHEN** an organizer pastes four lines: "1. Pedro", "- Pablo", "• Vale" and "2) Bill"
- **THEN** the app understands Pedro, Pablo, Vale and Bill

#### Scenario: List written as a sentence
- **WHEN** an organizer writes "Pedro, Vale, y Juan e Inés y" and, on a new line, "Bill"
- **THEN** the app understands Pedro, Vale, Juan, Inés and Bill

#### Scenario: List from a spreadsheet
- **WHEN** an organizer pastes two rows of two columns, first name and surname, with a tab between them
- **THEN** the app understands two people, each with their first name, a space and their surname

#### Scenario: List with emails
- **WHEN** an organizer pastes "Juan Pérez<juan@ejemplo.com>, vale@ejemplo.com, Pablo pablo@ejemplo.com" and taps "Agregar"
- **THEN** only Juan Pérez and Pablo are added, and no email is stored anywhere

#### Scenario: Nothing to add
- **WHEN** an organizer taps "Agregar" with the field empty, or with only commas
- **THEN** the app shows "Escribí al menos un nombre." and adds nobody

#### Scenario: Person's name too long
- **WHEN** an organizer adds a list with one name of 41 characters
- **THEN** the app shows "Cada nombre puede tener hasta 40 caracteres.", without saying that it is going to add anyone, adds nobody, and keeps the list in the field

#### Scenario: List too long
- **WHEN** an organizer pastes a list of 20.001 characters and taps "Agregar"
- **THEN** the app shows "La lista es demasiado larga. Pegá hasta 20.000 caracteres.", adds nobody, and keeps the list in the field

#### Scenario: Names shown as text
- **WHEN** an organizer adds a person called "<b>Ana</b>"
- **THEN** the game's page shows exactly "<b>Ana</b>", as text

### Requirement: No repeated names
Two people in one game SHALL NOT have the same name, since nobody could tell who they
were drawn for. Names that differ only in letter case, in spaces or in invisible characters
are the same; names that differ in an accent are not. When adding, the app SHALL leave out the repeated
names, add the rest, and say how many it left out.

#### Scenario: Someone already in the game
- **WHEN** Juan is in the game and the organizer adds "juan, Vale"
- **THEN** before adding, the app shows "Vamos a agregar a 1 persona: Vale. Salteamos 1 nombre repetido.", and tapping "Agregar" adds only Vale and shows "Agregamos a 1 persona. Salteamos 1 nombre repetido."

#### Scenario: Repeated within the list
- **WHEN** an organizer adds "Vale, Pablo, VALE"
- **THEN** Vale and Pablo are added once each, and the app shows "Agregamos a 2 personas. Salteamos 1 nombre repetido."

#### Scenario: Only repeated names
- **WHEN** Juan is in the game and the organizer adds "Juan"
- **THEN** the app shows "Ya hay alguien con ese nombre. Agregale el apellido o un apodo." with "Juan" still in the field, and adds nobody

#### Scenario: Organizer takes a used name
- **WHEN** Juan is in the game and the organizer changes "Tu nombre" to "Juan"
- **THEN** the app shows "Ya hay alguien con ese nombre. Agregale el apellido o un apodo." next to the field, and nothing changes

#### Scenario: Same name in two games
- **WHEN** Juan is in one of the organizer's games and they add "Juan" to another
- **THEN** he is added

### Requirement: Limit of people
A game SHALL have at most 50 people, the organizer included, also when requests arrive
at the same time. A list that would go over the limit SHALL add nobody.

#### Scenario: List over the limit
- **WHEN** a game has 48 people and the organizer adds 3 new names
- **THEN** the app shows "Un juego puede tener hasta 50 personas. Podés agregar 2 más.", without saying that it is going to add anyone, adds nobody, and keeps the list in the field

#### Scenario: Game already full
- **WHEN** a game has 50 people and the organizer adds one more
- **THEN** the app shows "Este juego ya tiene 50 personas, el máximo.", and adds nobody

#### Scenario: Lists sent at the same time
- **WHEN** a game has 45 people and 3 lists of 5 different names are sent at the same moment
- **THEN** one list is added whole, the other two are refused, and the game has 50 people

### Requirement: Remove a person
The organizer SHALL be able to remove anyone but themselves, from the person's options on
the game's page. The options SHALL say, beside the button, that what the person wrote is
deleted and their link stops working, and offer a way out. Removing a person SHALL delete
from the app their name, their profile, their wishes, what they chose about exclusions and every
exclusion that names them, and their link and their device's access with it.

#### Scenario: Remove someone
- **WHEN** an organizer opens the options of Juan, who has a profile and a wish, which say "Se borran su nombre, su perfil y sus deseos, y su link deja de funcionar." beside "Quitar del juego", and taps it
- **THEN** Juan is no longer in the list, the page says "Quitamos a Juan.", and neither his name nor anything he wrote is stored any more

#### Scenario: Change of mind
- **WHEN** an organizer opens Juan's options and taps "Cancelar" or presses Escape
- **THEN** Juan is still in the game, and focus goes back to the button that opened his options

#### Scenario: Remove someone who joined
- **WHEN** Juan has joined and Ana removes him
- **THEN** his device can no longer open his page, and his link shows "Este link no funciona"

#### Scenario: Organizer can't be removed
- **WHEN** an organizer opens their game, and also sends a request to remove themselves
- **THEN** the page offers no way to remove them, and the request changes nothing

#### Scenario: Already removed
- **WHEN** an organizer has the game open in two tabs, removes Juan in one, and then removes him in the other
- **THEN** the second tab shows the list without Juan, and no error

### Requirement: Send each person their link
The game's page SHALL offer "Mandar link" for everyone but the organizer who hasn't joined.
It SHALL open the device's share menu with a message that names the person, the organizer
and the game, holds the person's link and asks not to forward it. Where there is no share
menu, or it fails, the app SHALL copy the message and say so; if it can't copy either, it
SHALL show the message so the person can copy it by hand. Once the message is shared or
copied, or shown, the person's link counts as sent. Closing the share menu without choosing
SHALL change nothing. What happened SHALL be shown in that person's row, so it is in view on
a long list. Until somebody uses a person's link or it is replaced, sending again
SHALL give the same link. While a message is being sent, more taps on "Mandar link" SHALL do
nothing. If the page was out of date, the app SHALL bring the list up to date, and SHALL say
so when the link just sent doesn't work. If the connection drops, the row SHALL show it as a
failure, and a message shown to copy by hand SHALL stay.

#### Scenario: Share from a phone
- **WHEN** Ana taps "Mandar link" for Juan on a device with a share menu, and picks an app
- **THEN** the shared message is "Hola, Juan. Ana te invitó a jugar al amigo invisible en «Navidad en familia». Este link es solo para vos, no lo reenvíes:" followed by Juan's link, and Juan's row says "Todavía no entró" and "Anotamos que le mandaste el link."

#### Scenario: Copy where there is no share menu
- **WHEN** Ana taps "Mandar link" for Juan on a device without a share menu
- **THEN** the same message is copied, and Juan's row says "Todavía no entró" and "Copiamos el mensaje para Juan. Pegalo donde quieras mandárselo."

#### Scenario: Can't share or copy
- **WHEN** the device can neither share nor copy
- **THEN** Juan's row says "Todavía no entró" and shows "Copiá este mensaje y mandáselo a Juan:" and the message with its link, ready to select

#### Scenario: Close the share menu
- **WHEN** Ana opens the share menu for Juan and closes it without choosing anything
- **THEN** Juan's row still says "Falta mandarle el link", and no error is shown

#### Scenario: Send it again
- **WHEN** Ana sends Juan's link twice before he uses it
- **THEN** both messages hold the same link, and it works

#### Scenario: Saving that it was sent fails
- **WHEN** the app's database fails just after Ana copies Juan's message
- **THEN** Juan's row shows "Algo salió mal. Probá de nuevo en unos minutos." and still says "Falta mandarle el link", and the link in the message works

#### Scenario: The connection drops after sending
- **WHEN** the device can neither share nor copy, and the connection drops while the app records that Juan's link was sent
- **THEN** Juan's row shows "Algo salió mal. Probá de nuevo en unos minutos." and still shows the message to copy, and the rest of the page stays

#### Scenario: Tap send twice
- **WHEN** Ana taps "Mandar link" for Juan again while the share menu is still open
- **THEN** nothing is copied, and the link isn't marked as sent until she picks an app

#### Scenario: Send a link that was replaced
- **WHEN** Ana has the game open in two tabs, makes a new link for Juan in one, and then sends his link from the other
- **THEN** in that tab Juan's row says "Falta mandarle el link" and "El link que mandaste ya no funciona, porque hay uno más nuevo. Mandáselo de nuevo.", and "Mandar link" now sends the new one

#### Scenario: Send a replaced link when the newer one was used
- **WHEN** Ana has the game open in two tabs, makes a new link for Juan in one, he joins with it, and she then sends his link from the other
- **THEN** in that tab Juan's row says "Ya entró" and "El link que mandaste no funciona, pero Juan ya entró con uno más nuevo."

#### Scenario: Send a link to someone removed
- **WHEN** Ana has the game open in two tabs, removes Juan in one, and then sends his link from the other
- **THEN** that tab shows the list without Juan, and "Juan ya no está en el juego. El link que mandaste no funciona."

#### Scenario: Send a link to someone who just joined
- **WHEN** Juan joins with his link while Ana has the game open, and she then sends him that same link
- **THEN** his row says "Ya entró", with no "Mandar link" and no error

### Requirement: The list closes with the draw
Once a game is drawn (see the draw spec), nobody SHALL be added to it or removed from it, whatever the
rest of this spec allows before. The game's page SHALL offer neither, and the page to add people SHALL open the game's page
instead. A request sent from a page that was already open SHALL change nothing, and the
game's page SHALL say that the draw was already done. Sending links and making new ones SHALL still be possible.

#### Scenario: After the draw
- **WHEN** the game is drawn, and Ana opens it and Juan's options
- **THEN** the page has no "Agregar personas", and his options have "Hacer un link nuevo" and "Cancelar" but no "Quitar del juego"

#### Scenario: Adding from an open page
- **WHEN** Ana has "Agregar personas" open, draws in another tab, and then adds Luz
- **THEN** the game's page opens with "El sorteo ya se hizo, así que eso ya no se puede cambiar.", without Luz

#### Scenario: Removing from an open page
- **WHEN** Ana has Juan's options open, draws in another tab, and then taps "Quitar del juego"
- **THEN** the page says "El sorteo ya se hizo, así que eso ya no se puede cambiar.", Juan is still in the game, and everyone still gives to the same person

#### Scenario: Removing and drawing at the same time
- **WHEN** a request to remove Juan and one to draw arrive at the same moment
- **THEN** either he is removed and nobody gives to him, or the game is drawn with him in it

#### Scenario: Opening the page to add people
- **WHEN** the game is drawn and Ana opens the address to add people
- **THEN** the game's page opens with "El sorteo ya se hizo, así que eso ya no se puede cambiar."
