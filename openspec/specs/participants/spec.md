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
The organizer SHALL be able to remove anyone but themselves. Removing a person SHALL
delete their name from the app. The app SHALL NOT ask for confirmation, since so far a
person is only a name that can be written again.

#### Scenario: Remove someone
- **WHEN** an organizer taps the button that removes Juan
- **THEN** Juan is no longer in the list, the page says "Quitamos a Juan.", and his name is no longer stored

#### Scenario: Organizer can't be removed
- **WHEN** an organizer opens their game, and also sends a request to remove themselves
- **THEN** the page offers no way to remove them, and the request changes nothing

#### Scenario: Already removed
- **WHEN** an organizer has the game open in two tabs, removes Juan in one, and then removes him in the other
- **THEN** the second tab shows the list without Juan, and no error
