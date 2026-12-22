## MODIFIED Requirements

### Requirement: The participant's page
A participant's page SHALL show the game's name as its main heading, its delivery date, its
budget if it has one, how many people play, and everyone in it, in the same order as the
organizer sees them, with "(vos)" beside their own name and "Organiza" beside the
organizer's, or "Organiza, no juega" if they don't play. It SHALL say that the draw is still
to come and who runs it. It SHALL NOT say who has joined or whose link was sent, and SHALL
offer no way to change the game. It SHALL lead to each player's profile and to the person's
own, "Tu perfil" (see the profiles spec), as something optional, and to "Con quién no querés
que te toque" (see the exclusions spec). It SHALL show the game as it is each time the page is
opened.

#### Scenario: What a participant sees
- **WHEN** Juan opens his page in Ana's game, where Ana, Juan and Vale play
- **THEN** it shows the delivery date, the budget, "Juegan 3 personas", "Ana" with "Organiza", "Juan (vos)" and "Vale", and "Falta que se haga el sorteo. Lo hace Ana. Volvé a abrir tu link para ver si ya está."

#### Scenario: Who has joined stays private
- **WHEN** Vale hasn't joined and Juan opens his page
- **THEN** nothing on the page, nor in what the server sent, says that Vale hasn't joined, and there is no "Mandar link", "Agregar personas" or "Editar"

#### Scenario: The game changed
- **WHEN** Ana changes the delivery date and adds Pedro, and Juan opens his page again
- **THEN** it shows the new date and Pedro

#### Scenario: A participant sends a change
- **WHEN** a device that holds only Juan's link sends a request to edit the game, to add or remove people, or to make a new link
- **THEN** nothing in the game changes, and the device is taken to the sign-in page

#### Scenario: What a participant can do
- **WHEN** Juan opens his page, first with no profile, and again after writing one
- **THEN** the page says "Si querés, contá algo de vos: ayuda a quien te toque." and then "Tu perfil ya está a la vista de todos.", with "Tu perfil" and "Con quién no querés que te toque" both times
