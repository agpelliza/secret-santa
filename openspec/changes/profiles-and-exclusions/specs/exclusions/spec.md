## ADDED Requirements

### Requirement: Choose who not to be drawn with
A participant SHALL be able to mark, from their page, the people they don't want to be drawn
with. It works both ways: neither is to give to the other. The page SHALL list everyone else
who plays, in the order of the game's list, with those already marked. It SHALL say that
nobody sees what they choose, and that the organizer, by name, can also separate two people.
At least one person SHALL be left unmarked. Saving SHALL change only the people the page
listed: someone added since then stays unmarked, and someone removed is ignored.

#### Scenario: Mark someone
- **WHEN** Juan opens "Con quién no querés que te toque" from his page, marks Vale and taps "Guardar"
- **THEN** his page opens with "Guardamos tu elección.", and Vale is marked when he opens it again

#### Scenario: Change of mind
- **WHEN** Juan had marked Vale, unmarks her and saves
- **THEN** nobody is marked when he opens it again

#### Scenario: What the page explains
- **WHEN** Juan opens it in Ana's game
- **THEN** it says "No les vas a regalar, ni te van a regalar a vos. Nadie ve a quién elegís, tampoco Ana." and "Ana también puede separar a dos personas."

#### Scenario: Everyone marked
- **WHEN** Juan marks everyone and taps "Guardar"
- **THEN** the page shows "Dejá al menos a una persona sin marcar.", with his marks still there, and what he had saved before stays

#### Scenario: Nobody else yet
- **WHEN** Ana doesn't play and Juan is the only other person in the game, and he opens it
- **THEN** it says "Todavía no hay nadie más en el juego.", with nothing to mark and no "Guardar"

#### Scenario: The list changed meanwhile
- **WHEN** Juan has it open, Ana removes Vale and adds Luz, and he then marks Vale and Pedro and saves
- **THEN** Pedro is marked and Luz isn't when he opens it again, and no error is shown

### Requirement: Separate two people
The organizer SHALL be able to separate any two people who play, themselves included, and to
undo it. It works both ways, as what a participant marks does. The page SHALL list the pairs
the organizer separated in which both still play, in the order they were added, and SHALL say
that each person can also choose on their own, and that nobody sees that. It SHALL say nothing
about whether anyone has. A pair SHALL be the same whichever name comes first. Undoing a pair
that is no longer there SHALL bring the list up to date, with no error.

#### Scenario: Separate a couple
- **WHEN** Ana opens "Separar personas" from the game's page, chooses Juan and Vale and taps "Separar"
- **THEN** the page lists "Juan y Vale" and says "Listo, a Juan y Vale no les va a tocar regalarse."

#### Scenario: Separate yourself from someone
- **WHEN** Ana, who plays, chooses "Ana (vos)" and Pedro, and taps "Separar"
- **THEN** the page lists "Ana (vos) y Pedro"

#### Scenario: Undo it
- **WHEN** Ana taps "Quitar" beside "Juan y Vale"
- **THEN** the pair is no longer listed, and the page says "Listo, a Juan y Vale les puede volver a tocar regalarse, salvo que hayan elegido que no por su cuenta."

#### Scenario: Undone in another tab
- **WHEN** Ana has "Separar personas" open in two tabs, and taps "Quitar" beside "Juan y Vale" in both
- **THEN** the second tab lists no pair and shows no error

#### Scenario: What the page explains to the organizer
- **WHEN** Ana opens "Separar personas" in a game where Juan marked Vale
- **THEN** it says "Acá ves solo lo que separaste vos. Cada persona también puede elegir por su cuenta, y eso no lo ve nadie.", and doesn't list Juan and Vale

#### Scenario: The same person twice, or nobody
- **WHEN** Ana taps "Separar" with Juan chosen twice, and then with only one person chosen
- **THEN** the page shows "Elegí dos personas distintas." and then "Elegí a las dos personas.", with her choices still there, and separates nobody

#### Scenario: Already separated
- **WHEN** Ana separated Juan and Vale, and then chooses Vale and Juan
- **THEN** the page says "Ya habías separado a Vale y Juan.", and lists them once

#### Scenario: Not enough people
- **WHEN** fewer than two people play and Ana opens "Separar personas"
- **THEN** it says "Primero agregá personas al juego.", with nothing to choose

#### Scenario: Someone was removed meanwhile
- **WHEN** Ana has "Separar personas" open in two tabs, removes Juan from the game in one, and separates Juan and Vale in the other
- **THEN** that tab shows "Una de esas personas ya no está en el juego.", and no longer offers Juan

### Requirement: Exclusions are private
What a participant marked SHALL be shown and sent only to the device that holds their link.
What the organizer separated SHALL be shown and sent only to the organizer. The app SHALL give
no sign of either to anybody else, the people concerned included. If the organizer and a
person choose the same pair, each SHALL keep theirs when the other undoes it.

#### Scenario: Nobody else sees a choice
- **WHEN** Juan marked Vale, and Vale opens each of her pages, and Ana each of the game's
- **THEN** each looks and is sent the same as if Juan had marked nobody

#### Scenario: The organizer's pairs stay with the organizer
- **WHEN** Ana separated Juan and Vale, and Juan opens each of his pages
- **THEN** each looks and is sent the same as if she had separated nobody

#### Scenario: Both chose the same pair
- **WHEN** Juan marked Vale, Ana also separated them, and Ana then undoes hers
- **THEN** Juan still has Vale marked

#### Scenario: Choosing for someone else
- **WHEN** Vale's device sends a request to change what Juan marked, or to separate Juan and Pedro, and Ana sends one to change what Juan marked
- **THEN** nothing changes

#### Scenario: Another game's people
- **WHEN** Juan's device, and Ana from her own game, send requests that name a person of another game
- **THEN** nothing is saved about that person, and the answer says nothing about them

### Requirement: Exclusions follow the people
Removing a person SHALL delete every exclusion that names them. While an organizer doesn't
play, exclusions that name them SHALL NOT be shown and SHALL have no effect, and SHALL be back
if they play again.

#### Scenario: Remove someone excluded
- **WHEN** Juan marked Vale, Ana separated Vale and Pedro, and Ana removes Vale
- **THEN** nothing about Vale is stored, Juan has nobody marked, and Ana has nobody separated

#### Scenario: The organizer stops playing
- **WHEN** Juan marked Ana, Ana stops playing, Juan saves his choice without her in the list, and she plays again
- **THEN** Juan has Ana marked

### Requirement: Failures with exclusions
When the app fails while saving, or the connection drops before an answer arrives, it SHALL
show "Algo salió mal. Probá de nuevo en unos minutos." and keep what was chosen. When a page
can't be opened, the app SHALL show its error page, with a way to try again. No failure SHALL
put a name or a choice in the log. A device that lost its access, and an organizer who was
signed out, SHALL get the same answers as with a profile (see the profiles spec).

#### Scenario: Saving a choice fails
- **WHEN** the app's database fails while Juan saves his marks, and while Ana separates two people and undoes a pair
- **THEN** each time the page shows "Algo salió mal. Probá de nuevo en unos minutos.", with what they chose still there, and what was saved before is unchanged

#### Scenario: The connection drops while choosing
- **WHEN** the connection drops while Juan saves his marks, and he saves again once it is back
- **THEN** the page shows "Algo salió mal. Probá de nuevo en unos minutos." with his marks still there, and the second time they are saved

#### Scenario: What the log says about a choice
- **WHEN** the app's database fails while Juan saves his marks
- **THEN** the log says which step failed, and contains no name and nothing about whom he marked

#### Scenario: Losing access while choosing
- **WHEN** Juan has his choice open and Ana makes a new link for him, or Ana has "Separar personas" open and her account is signed out from another device, and each then saves
- **THEN** Juan sees "Este link no funciona" and Ana is taken to the sign-in page, and nothing is saved
