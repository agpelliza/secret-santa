## MODIFIED Requirements

### Requirement: A new link replaces the old one
The organizer SHALL be able to make a new link for anyone but themselves.
The person's options SHALL say, beside the button, that the old link stops working and, if
the person joined, that the device they used is disconnected. Once the game is drawn, they SHALL also say
that whoever opens the new link will see who the person gives to, and that the page says so if it was already
seen (see the draw spec). The old link SHALL then stop working, its device SHALL lose
access to the person's page at once, and the person SHALL go back to "Falta mandarle el
link". Everything else about the person SHALL stay. If the person joined, was removed or got
another new link after the page was loaded, the app SHALL make no new link, and SHALL bring
the list up to date.

#### Scenario: Somebody else used the link
- **WHEN** another device confirmed Juan's link, and Ana makes a new link for him and sends it
- **THEN** the other device can no longer open Juan's page, and Juan confirms with the new link on his

#### Scenario: Making a new link
- **WHEN** Pedro has joined, and Ana opens his options, which say "El link de antes deja de funcionar, y el dispositivo que lo usó se desconecta." beside "Hacer un link nuevo", and taps it
- **THEN** his row says "Falta mandarle el link" and "Hicimos un link nuevo para Pedro. Mandáselo.", and has "Mandar link" again

#### Scenario: Sent to the wrong chat
- **WHEN** Ana sent Juan's link to the wrong person, nobody confirmed it, and she makes a new one from his options, which say "El link de antes deja de funcionar."
- **THEN** the old link shows "Este link no funciona", and the new one asks "¿Sos Juan?"

#### Scenario: A link never marked as sent
- **WHEN** Ana sent Juan's link to the wrong person, his row still says "Falta mandarle el link" because saving it failed, and she makes a new one
- **THEN** the old link shows "Este link no funciona", and the new one asks "¿Sos Juan?"

#### Scenario: The person joined meanwhile
- **WHEN** Ana opens Juan's options before he joins, he joins, and she then taps "Hacer un link nuevo"
- **THEN** his device still opens his page, and his row says "Ya entró" and "Juan entró mientras tanto. Si igual querés hacerle un link nuevo, volvé a abrir sus opciones."

#### Scenario: Already replaced or removed
- **WHEN** Ana has the game open in two tabs, makes a new link for Juan and removes Vale in one, and then makes a new link for each in the other
- **THEN** Juan's link from the first tab still works and his row says "Juan ya tiene un link más nuevo que el que veías.", and the list is shown without Vale and with no error

#### Scenario: A new link once the game is drawn
- **WHEN** the game is drawn, and Ana opens Pedro's options, whether or not he has seen who he gives to
- **THEN** beside "Hacer un link nuevo" they also say "Quien abra el nuevo va a ver a quién le regala Pedro. Si ya se vio con un link anterior, la página lo dice."

### Requirement: The participant's page
A participant's page SHALL show the game's name as its main heading, its delivery date, its
budget if it has one, how many people play, and everyone in it, in the same order as the
organizer sees them, with "(vos)" beside their own name and "Organiza" beside the
organizer's, or "Organiza, no juega" if they don't play. Until the game is drawn, it SHALL say that the draw is still
to come and who runs it; from then on, that it is done, whether the organizer drew with their own list, and let the person see who they give to (see the draw spec). It SHALL NOT say who has joined or whose link was sent, and SHALL
offer no way to change the game. It SHALL lead to each player's profile and to the person's
own, "Tu perfil" (see the profiles spec), as something optional, and, until the game is drawn, to "Con quién no querés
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

#### Scenario: The game was drawn
- **WHEN** Ana draws the game, and Juan opens his page again
- **THEN** it says "El sorteo ya está hecho." with "Ver a quién le regalás", no longer says that the draw is to come, and still has "Tu perfil" and everyone's names but no "Con quién no querés que te toque"
