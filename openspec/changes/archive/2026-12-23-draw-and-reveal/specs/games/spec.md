## MODIFIED Requirements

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
the rule against repeated names in a game (see the participants spec).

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
