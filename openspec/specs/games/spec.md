# games Specification

## Purpose
Lets an organizer create a Secret Santa game, see it and change its details, and keeps
every game closed to anyone who isn't part of it.

## Requirements

### Requirement: Create a game
A signed-in person SHALL be able to create a game, and becomes its only organizer. The
form SHALL ask for:
- the game's name: required, up to 60 characters;
- "Tu nombre", the name the others will see: required, up to 40 characters;
- the delivery date: required, from today to one year from today, both included, where
  today is the date in Buenos Aires;
- a suggested budget in pesos: optional, a "Desde" and a "Hasta", either of which may be
  left empty. Each is a whole number from 1 to 99.999.999, written with or without dots
  between thousands and with or without "$". "Desde" can't be more than "Hasta";
- how long to keep the game after its delivery date (see the data-retention spec): "1 mes", "3 meses", "6 meses", "1 año" or "2
  años", with "1 año" chosen unless the person changes it. The form SHALL say that the game is then deleted with everything in it;
- "Yo también participo": on unless the person turns it off.

Invisible characters SHALL be ignored, and tabs and other white space count as spaces.
Spaces around a value SHALL be ignored, and repeated spaces inside a name SHALL count as
one. When something is wrong, the app SHALL create nothing, keep everything typed, and show every problem next to its field. A name
for the organizer that is too long shows "Tu nombre puede tener hasta 40 caracteres."
An account SHALL be able to have at most 20 games, also when requests arrive at the same
time.

#### Scenario: Game created
- **WHEN** a person fills in "Navidad en familia", "Ana", a delivery date one month from today, a budget from 15000 to 25000, and taps "Crear juego"
- **THEN** the game's page opens, with "Navidad en familia" as its main heading, its delivery date and budget, and Ana as the only person in it

#### Scenario: Only the required details
- **WHEN** a person creates a game with a name, their name and a date, and leaves the budget empty
- **THEN** the game is created, and its page shows no budget

#### Scenario: One end of the budget
- **WHEN** a person creates a game with only "Hasta" filled in, with "25.000", and another with only "Desde", with "15.000"
- **THEN** the first game's page shows "Presupuesto: hasta $ 25.000", and the second "Presupuesto: desde $ 15.000"

#### Scenario: Organizer who doesn't play
- **WHEN** a person turns off "Yo también participo" and creates the game
- **THEN** the game's page shows them as "Organizás, no jugás", "Todavía no juega nadie" and "Hacen falta al menos 3 para jugar."

#### Scenario: Missing names
- **WHEN** a person taps "Crear juego" with a date but with the game's name and their name empty
- **THEN** the app shows "Ponele un nombre al juego." and "Escribí tu nombre." next to their fields, keeps the date, and creates nothing

#### Scenario: Name too long
- **WHEN** a person sends a game's name of 61 characters
- **THEN** the app shows "El nombre puede tener hasta 60 caracteres." next to the field and creates nothing

#### Scenario: Organizer's name too long
- **WHEN** a person sends their own name with 41 characters
- **THEN** the app shows "Tu nombre puede tener hasta 40 caracteres." next to the field and creates nothing

#### Scenario: Date out of range
- **WHEN** a person sends no date, yesterday's date, or a date more than one year from today
- **THEN** the app shows "Elegí una fecha entre hoy y dentro de un año." next to the field and creates nothing

#### Scenario: Today in Buenos Aires
- **WHEN** it is 22:30 on 23 December in Buenos Aires, already 24 December in UTC, and a person creates a game for 23 December
- **THEN** the game is created

#### Scenario: Budget upside down
- **WHEN** a person sends a budget from 25000 to 15000
- **THEN** the app shows "El «desde» no puede ser más que el «hasta»." next to the budget and creates nothing

#### Scenario: Budget that isn't a whole amount
- **WHEN** a person types "20 lucas", "0" or "15000,50" in either end of the budget
- **THEN** the app shows "Escribí un monto en pesos, sin centavos. Por ejemplo, 15.000." next to the budget and creates nothing

#### Scenario: Too many games
- **WHEN** an account with 20 games tries to create another
- **THEN** the app shows "Ya tenés 20 juegos, el máximo por cuenta." and creates nothing

#### Scenario: Games created at the same time
- **WHEN** an account with 19 games sends 5 requests to create a game at the same moment
- **THEN** one game is created, and the account has 20

#### Scenario: How long to keep it
- **WHEN** a person opens the form, sees "1 año" chosen under "Cuánto guardarlo después de la entrega" with "Después se borra solo, con todo lo que tiene.", chooses "3 meses" and creates the game with a delivery date one month from today
- **THEN** the game's page shows "Se borra:" and the date 3 months after the delivery

#### Scenario: A time that isn't offered
- **WHEN** a request to create a game asks to keep it for 5 years, or doesn't say how long
- **THEN** the app shows "Elegí cuánto guardarlo." next to the field and creates nothing

### Requirement: The game's page
A game's page SHALL show its name as the main heading, its delivery date, its budget if
it has one, how many people play, and everyone in it, with the organizer first and then
in the order they were added. While fewer than 3 people play, it SHALL say that at least
3 are needed, and from 3 on it SHALL offer "Sortear" (see the draw spec). It SHALL offer "Agregar personas" and "Editar", and a way back to My games.
Beside each person but the organizer it SHALL say where their link stands: "Falta mandarle
el link", "Todavía no entró" once it was sent, or "Ya entró" once somebody confirmed it. It
SHALL also say how many of them have joined, once there is anyone but the organizer. For
each of them it SHALL offer their options: making a new link and removing them. The name of
each person who plays SHALL lead to their profile (see the profiles spec), and the page SHALL
offer "A quiénes separar" (see the exclusions spec) and, to an organizer who plays, "Tu perfil"
and "Con quién no querés que te toque".

Once the game is drawn, the page SHALL say so, and SHALL let the organizer tell everyone and, if they
play, see who they give to (see the draw spec). It SHALL no longer offer "Sortear", "Agregar personas", removing
anyone, "A quiénes separar" nor "Con quién no querés que te toque". The rest SHALL stay.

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

#### Scenario: Ways into profiles and exclusions
- **WHEN** Ana, who plays, opens her game with Juan in it
- **THEN** the page offers "Tu perfil", "Con quién no querés que te toque" and "A quiénes separar", and Juan's name leads to his profile

#### Scenario: Ready to draw
- **WHEN** 2 people play, and then Ana adds a third
- **THEN** the page offers "Sortear" only the second time, together with "Agregar personas"

#### Scenario: After the draw
- **WHEN** Ana, who plays, draws the game and opens it again from My games
- **THEN** the page says "El sorteo ya está hecho.", offers "Ver a quién le regalás", "Avisarles a todos", "Editar" and "Tu perfil", still says where each link stands, and has no "Sortear", "Agregar personas", "A quiénes separar" nor "Con quién no querés que te toque"

### Requirement: Edit the game's details
The organizer SHALL be able to change everything they chose when creating the game, with
the same form, filled in with the current values, and the same rules. A delivery date
that isn't changed SHALL be accepted even if it has passed. "Tu nombre" SHALL also follow
the rule against repeated names in a game (see the participants spec). The page SHALL also offer "Borrar el juego" (see the
data-retention spec).

When the organizer changes how long to keep the game, and with that its deletion date would be tomorrow or earlier, the app SHALL
save nothing and say why, so that a change never deletes a game that same night. A time that isn't changed SHALL be accepted.

Once the game is drawn, the form SHALL NOT offer "Yo también participo", and SHALL say that who plays can't
change any more. If a form that was already open then changes it, nothing SHALL be saved, what was
typed SHALL stay, and the form SHALL say why.

#### Scenario: Change the details
- **WHEN** an organizer changes the game's name, date and budget and taps "Guardar"
- **THEN** the game's page opens with the new details, and the people in it are the same

#### Scenario: Stop playing
- **WHEN** an organizer who plays in a game with two other people turns off "Yo también participo" and saves
- **THEN** the page shows "Juegan 2 personas" and "Hacen falta al menos 3 para jugar."

#### Scenario: Invalid change
- **WHEN** an organizer clears the game's name and taps "Guardar"
- **THEN** the app shows "Ponele un nombre al juego." next to the field, and the game keeps its details

#### Scenario: Date already passed
- **WHEN** an organizer changes only the name of a game whose delivery date was yesterday
- **THEN** the change is saved, and the date stays the same

#### Scenario: Leave without saving
- **WHEN** an organizer changes the name in the form and goes back without tapping "Guardar"
- **THEN** the game keeps its details

#### Scenario: Edit after the draw
- **WHEN** the game is drawn, and Ana opens "Editar" and changes its name, its date and "Tu nombre"
- **THEN** the form says "El sorteo ya se hizo, así que no se puede cambiar quién juega.", has no "Yo también participo", the changes are saved, and Ana still plays

#### Scenario: Stop playing from an open form
- **WHEN** Ana has "Editar" open, draws in another tab, and then changes the game's name, turns off "Yo también participo" and taps "Guardar"
- **THEN** the form says "El sorteo ya se hizo, así que no se puede cambiar quién juega.", with the new name still in it, nothing is saved, and Ana still plays

#### Scenario: Keep it for less time
- **WHEN** a game is delivered a month from today and kept for 1 year, and Ana changes it to "6 meses" and taps "Guardar"
- **THEN** the game's page shows "Se borra:" and the date 6 months after the delivery

#### Scenario: A time that already passed
- **WHEN** a game was delivered 2 months ago and is kept for 1 year, and Ana changes it to "1 mes" and taps "Guardar"
- **THEN** the form says "Con ese tiempo se borraría enseguida. Elegí más tiempo, o borralo ahora." next to the field, with "1 mes" still chosen, and the game keeps its deletion date

#### Scenario: A time that ends tomorrow
- **WHEN** Ana has two delivered games kept for 1 year, and changes both to "1 mes": with that, one would be deleted tomorrow and the other the day after
- **THEN** the first change is refused with "Con ese tiempo se borraría enseguida. Elegí más tiempo, o borralo ahora.", and the second is saved

#### Scenario: Edit on the last day
- **WHEN** a game's deletion date is today, the cleanup hasn't run, and Ana changes only its name
- **THEN** the change is saved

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
