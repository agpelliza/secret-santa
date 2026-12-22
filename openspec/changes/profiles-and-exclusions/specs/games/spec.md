## MODIFIED Requirements

### Requirement: The game's page
A game's page SHALL show its name as the main heading, its delivery date, its budget if
it has one, how many people play, and everyone in it, with the organizer first and then
in the order they were added. While fewer than 3 people play, it SHALL say that at least
3 are needed. It SHALL offer "Agregar personas" and "Editar", and a way back to My games.
Beside each person but the organizer it SHALL say where their link stands: "Falta mandarle
el link", "Todavía no entró" once it was sent, or "Ya entró" once somebody confirmed it. It
SHALL also say how many of them have joined, once there is anyone but the organizer. For
each of them it SHALL offer their options: making a new link and removing them. The name of
each person who plays SHALL lead to their profile (see the profiles spec), and the page SHALL
offer "A quiénes separar" (see the exclusions spec) and, to an organizer who plays, "Tu perfil"
and "Con quién no querés que te toque".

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
