## MODIFIED Requirements

### Requirement: The game's page
A game's page SHALL show its name as the main heading, its delivery date, its budget if
it has one, how many people play, and everyone in it, with the organizer first and then
in the order they were added. While fewer than 3 people play, it SHALL say that at least
3 are needed. It SHALL offer "Agregar personas" and "Editar", and a way back to My games.
Beside each person but the organizer it SHALL say where their link stands: "Falta mandarle
el link", "Todavía no entró" once it was sent, or "Ya entró" once somebody confirmed it. It
SHALL also say how many of them have joined, once there is anyone but the organizer. For
each of them it SHALL offer their options: making a new link and removing them.

#### Scenario: Fewer than three people
- **WHEN** an organizer who plays opens a game with one other person
- **THEN** the page shows "Juegan 2 personas" and "Hacen falta al menos 3 para jugar."

#### Scenario: Enough people
- **WHEN** an organizer who plays opens a game with two other people
- **THEN** the page shows "Juegan 3 personas", without saying that more are needed

#### Scenario: Reopen a game
- **WHEN** an organizer creates a game, adds people, signs out, signs in on another device and opens the game from My games
- **THEN** the page shows the same details and people

#### Scenario: Where each link stands
- **WHEN** Juan's link was never sent, Vale's was sent, and Pedro has joined
- **THEN** their rows say "Falta mandarle el link", "Todavía no entró" and "Ya entró", Pedro's has no "Mandar link", and the page says "Ya entró 1 de 3 personas."

#### Scenario: Nobody or everybody has joined
- **WHEN** a game has Juan and Vale besides the organizer, and first neither and then both have joined
- **THEN** the page says "Todavía no entró nadie." and then "Ya entraron todas las personas."

#### Scenario: Only the organizer
- **WHEN** a game has nobody but its organizer
- **THEN** the page says nothing about who has joined

### Requirement: Only the organizer can open a game
Only the account that organizes a game SHALL be able to open its page or change it, whether
through a page or by sending a request directly. The people in it have a page of their own,
which their link opens (see the personal-links spec). For anyone
else signed in, the app SHALL answer as it does for a game that doesn't exist. A device
that isn't signed in SHALL be taken to the sign-in page. If it was signed out while a
form was open, what was typed is lost.

#### Scenario: Someone else's game
- **WHEN** a signed-in person opens the address of another account's game, of its edit page or of its add-people page
- **THEN** the page shown is "No encontramos esta página", the same as for a game that doesn't exist

#### Scenario: Changing someone else's game
- **WHEN** a signed-in person sends a request to edit another account's game, to add or remove its people, or to make a new link or mark one as sent
- **THEN** nothing in that game changes, and the answer is the same as for a game that doesn't exist

#### Scenario: Signed-out device opens a game
- **WHEN** a device that isn't signed in opens a game's address or the create-a-game page
- **THEN** it is taken to the sign-in page

#### Scenario: Signed-out device sends a change
- **WHEN** a device that was signed out from another one, with a form or a game still open, sends a request to create or edit a game, to add or remove people, or to make a new link or mark one as sent
- **THEN** nothing is created or changed, and the device is taken to the sign-in page. A link it had just shared or copied still works

### Requirement: Failures with a game
When the app fails while creating or changing a game, its people or their links, even while checking
who is signed in, it SHALL change nothing, keep what was typed, and show "Algo salió mal. Probá de nuevo en unos minutos."
When a page about a game can't be opened, the app SHALL show its error page, with a way
to try again. Once a page has loaded, a button that saves SHALL show that it is working and SHALL NOT
send its form twice. When the connection drops before an answer arrives, the app SHALL show
the same message and keep what was typed, though the change may have been saved. For a new
game it SHALL say instead that it may exist already, since trying again would create another.

#### Scenario: Creating fails
- **WHEN** the app's database fails while a person creates a game
- **THEN** the form shows "Algo salió mal. Probá de nuevo en unos minutos." with everything they typed, and no game is created

#### Scenario: Adding people fails
- **WHEN** the app's database fails while an organizer adds a list of 5 people
- **THEN** the app shows "Algo salió mal. Probá de nuevo en unos minutos." with the list still in the field, and none of the 5 is added

#### Scenario: Removing someone fails
- **WHEN** the app's database fails while an organizer removes Juan
- **THEN** the game's page shows "Algo salió mal. Probá de nuevo en unos minutos.", and Juan is still in the game

#### Scenario: Opening a game fails
- **WHEN** the app's database fails while an organizer opens their game
- **THEN** the page's heading is "Algo salió mal", and it has a "Reintentar" button that opens the game once the database works again

#### Scenario: Pressing create twice
- **WHEN** a person taps "Crear juego" twice quickly on a page that has loaded
- **THEN** the button shows "Creando…" and one game is created

#### Scenario: Making a new link fails
- **WHEN** the app's database fails while an organizer makes a new link for Juan
- **THEN** the game's page shows "Algo salió mal. Probá de nuevo en unos minutos.", and Juan's old link and device still work

#### Scenario: The connection drops while saving
- **WHEN** the connection drops while an organizer adds a list of 5 people, and again while they remove Juan
- **THEN** each time the page shows "Algo salió mal. Probá de nuevo en unos minutos.", with the list still in the field after the first, and Juan still in the game's list after the second

#### Scenario: The connection drops while creating
- **WHEN** a person taps "Crear juego" and the connection drops before the answer arrives
- **THEN** the form shows "No sabemos si el juego se creó. Fijate en Mis juegos antes de probar de nuevo.", with everything they typed
