# data-retention Specification

## Purpose
Keeps what people write only as long as it is useful: games and unused accounts are deleted on their own, and an organizer can
delete a game at any time.

## Requirements

### Requirement: Delete a game when its time ends
Every game SHALL have a deletion date: its delivery date plus the time the organizer chose to keep it (see the games
spec), on the same day of the month or, if that month doesn't have it, on its last day. From that date on, in Buenos Aires, the first daily cleanup that runs SHALL delete the game, whether or not it
was drawn. Until then the game SHALL work as always.

#### Scenario: The day comes
- **WHEN** a drawn game is kept for 1 year, and the cleanup runs the day before its deletion date and again on that date
- **THEN** after the first run Ana and Juan still open their pages, and after the second the game is in nobody's pages: Ana's My games doesn't list it, its address shows "No encontramos esta página", and Juan's link shows "Este link no funciona"

#### Scenario: A game that was never drawn
- **WHEN** a game's deletion date passes without a draw, and the cleanup runs
- **THEN** the game is deleted

#### Scenario: A shorter month
- **WHEN** a game is delivered on 30 November 2026 and kept for 3 months
- **THEN** its deletion date is 28 February 2027

#### Scenario: Today in Buenos Aires
- **WHEN** a game's deletion date is 24 December, and the cleanup runs when it is 22:30 on 23 December in Buenos Aires, already 24 December in UTC
- **THEN** the game is still there

#### Scenario: Moving the delivery date
- **WHEN** a game was due to be deleted tomorrow, Ana moves its delivery date to next month, and the cleanup runs two days later
- **THEN** the game is still there, with its deletion date moved

#### Scenario: The cleanup missed some days
- **WHEN** the cleanup doesn't run on a game's deletion date nor on the two days after, and then runs
- **THEN** the game is deleted

#### Scenario: Only the games whose time came
- **WHEN** the cleanup runs, and one of Ana's two games has reached its deletion date
- **THEN** the other game, with everyone and everything in it, is as it was

### Requirement: Show when a game will be deleted
The game's page, its card in My games and each participant's page SHALL show the game's deletion date. The pages SHALL
show the date that follows from the game as it is when they are opened.

#### Scenario: Where the date is shown
- **WHEN** a game is delivered a month from today and kept for 1 year, and Ana opens My games and the game, and Juan opens his page
- **THEN** all three show "Se borra:" and the date 1 year after the delivery in words, such as "Se borra: viernes, 24 de diciembre de 2027"

#### Scenario: The date moves
- **WHEN** Ana changes that game to be kept for 1 month, and she and Juan open their pages again
- **THEN** both show the date 1 month after the delivery

### Requirement: Delete a game now
The organizer SHALL be able to delete their game at any time, from the page that edits it. A page SHALL first
ask, and say what will be deleted, that the links stop working, that the app tells nobody, and that it can't be undone. Once the game is
drawn it SHALL also say that nobody will be able to see who they give to. Opening that page SHALL delete nothing. When the organizer confirms, the game SHALL be
deleted at once, and the app SHALL open My games and say so. Nobody else SHALL be able to delete it, whether through a page or by sending a
request directly.

#### Scenario: Before the draw
- **WHEN** Ana opens "Editar" on a game with Juan and Vale and taps "Borrar el juego"
- **THEN** the page asks "¿Borrar el juego?", names "Navidad en familia", says "Se borran las personas, lo que escribió cada una y todo lo demás del juego.", "Los links dejan de funcionar. No le avisamos a nadie, así que contales vos." and "No se puede deshacer.", and says nothing about a draw

#### Scenario: Confirm
- **WHEN** Ana taps "Borrar el juego" on that page
- **THEN** My games opens without the game and with "Borramos el juego.", and Juan's link shows "Este link no funciona"

#### Scenario: After the draw
- **WHEN** the game is drawn, and Ana opens the page that asks and confirms
- **THEN** the page also says "También se borra el sorteo: nadie va a poder ver a quién le regala.", and the game is deleted

#### Scenario: Change your mind
- **WHEN** Ana opens the page that asks and taps "Cancelar"
- **THEN** "Editar" opens, and the game is as it was

#### Scenario: Someone is using the game
- **WHEN** Juan has his page open, Ana deletes the game, and he then saves his profile, or loads his page again
- **THEN** he sees "Este link no funciona", and nothing is saved

#### Scenario: Already deleted in another tab
- **WHEN** Ana has the page that asks open in two tabs and confirms in both
- **THEN** the second also opens My games, which says "Ese juego ya no está."

#### Scenario: Someone else's game
- **WHEN** another signed-in account opens the page that asks for Ana's game, and then sends the request that deletes it
- **THEN** the page is "No encontramos esta página", the request is answered as for a game that doesn't exist, and Ana's game is as it was

#### Scenario: A participant or a signed-out device
- **WHEN** a device that holds only Juan's link, or none at all, sends the request that deletes Ana's game
- **THEN** it is taken to the sign-in page, and the game is as it was

#### Scenario: Room for another game
- **WHEN** an account with 20 games deletes one and creates another
- **THEN** the new game is created

#### Scenario: Confirm before the scripts load
- **WHEN** Ana confirms on a browser that hasn't loaded the page's scripts
- **THEN** the game is deleted, and My games says "Borramos el juego."

### Requirement: Nothing remains of a deleted game
However a game is deleted, the app SHALL keep nothing about it: not its details, the people in it, their links, profiles, wishes and
choices, the suggestions, nor who gives to whom and who had looked. It SHALL keep no list of deleted games. The organizer's account and their other games SHALL stay.

#### Scenario: Look for what is left
- **WHEN** a drawn game with 4 people, all with a profile, a wish, a saved choice and a used link, and with a suggestion, is deleted by hand, and another like it by the cleanup
- **THEN** no table of the app has a row with the id of either game or of anyone in them

#### Scenario: What the log says
- **WHEN** a game is deleted by hand, and others by the cleanup
- **THEN** nothing the app writes to its log has the id or name of a game or of anyone in it, and the cleanup says only how many games and accounts it deleted

### Requirement: Delete unused accounts
The daily cleanup SHALL delete every account that has no games and has gone more than a year without being used, with
its email, its signed-in devices and its user in the sign-in service. An account is used when somebody signs in to it or, on
a device signed in to it, opens My games, My account, the pages of a game it organizes or anybody's personal link. Opening a participant's page by its own address, without the link, SHALL NOT count: that page
works without the account, and losing the account takes nothing from it. An account with a game, or with a sign-in code sent in the last 24 hours, SHALL be kept. "Mi cuenta" SHALL say when an account is deleted. Whoever signs in
later with the same email SHALL get a new account, as the first time.

#### Scenario: A year without use
- **WHEN** an account has no games, was last used 367 days ago on a device that is still signed in, and the cleanup runs
- **THEN** neither the app nor the sign-in service has its email, and that device is taken to the sign-in page

#### Scenario: Used within the year
- **WHEN** an account has no games, was last used 364 days ago and then signed out of every device, and the cleanup runs
- **THEN** the account is still there

#### Scenario: Only a participant's page
- **WHEN** an account has no games, was last used 367 days ago on a device that also holds Juan's link, that device opened Juan's page yesterday by its own address, and the cleanup runs
- **THEN** the account is deleted, and Juan's page still opens there

#### Scenario: A code on its way
- **WHEN** an account has no games, was last used 2 years ago, its email just got a sign-in code, and the cleanup runs before the code is typed
- **THEN** the code signs the person in to the same account

#### Scenario: An account with a game
- **WHEN** an account was last used 2 years ago and has a game whose deletion date hasn't come, and the cleanup runs
- **THEN** the account and the game are still there

#### Scenario: Its last game goes the same day
- **WHEN** an account was last used 2 years ago, its only game reaches its deletion date, and the cleanup runs
- **THEN** both the game and the account are deleted

#### Scenario: Come back later
- **WHEN** a person whose account was deleted signs in with the same email
- **THEN** they get a code, sign in, and My games says "Todavía no tenés juegos."

#### Scenario: What My account says
- **WHEN** a signed-in person opens My account
- **THEN** it says "Si no organizás ningún juego y no entrás a tu cuenta durante un año, la borramos con tu email."

### Requirement: The daily cleanup
The app SHALL have an address that runs the cleanup, for its host to call once a day, early in the morning in Buenos Aires. It SHALL run only when called with
the app's secret for it. Any other call, or any call when no long enough secret is set, SHALL delete nothing. What is deleted SHALL NOT depend on
anything in the call. The cleanup SHALL also delete the data about sign-in codes and devices whose time has passed (see the accounts spec), without waiting for
somebody to sign in. If one part fails, the others SHALL still run, the call SHALL answer that it failed, and the next cleanup SHALL
do what was left.

#### Scenario: Called without the secret
- **WHEN** a game has reached its deletion date, and somebody calls the address with no secret, with a wrong one, or while the app has none set
- **THEN** each time the call is refused, and the game is still there

#### Scenario: Run twice
- **WHEN** the cleanup is called twice at the same moment
- **THEN** both calls answer that it went well, and each game and account whose time came is gone

#### Scenario: Old sign-in data
- **WHEN** the counts and codes of a sign-in are more than 24 hours old, an email that never finished signing in was tried more than 24 hours ago, nobody has asked for a code since, and the cleanup runs
- **THEN** none of them is kept, in the app or in the sign-in service

#### Scenario: One part fails
- **WHEN** deleting games fails, while an unused account is due, and the cleanup runs, and runs again once the failure is over
- **THEN** the first run deletes the account, answers that it failed and leaves the game whole, and the second deletes the game

#### Scenario: Seen while the game is deleted
- **WHEN** Juan taps "Ver a quién le regalás" for the first time at the same moment that the game is deleted, by hand or by the cleanup
- **THEN** the game is deleted, and Juan sees either the name or "Este link no funciona", never "Algo salió mal. Probá de nuevo en unos minutos."

#### Scenario: Changed while the cleanup runs
- **WHEN** Ana moves a game's delivery date to next month at the same moment that the cleanup would delete it
- **THEN** either the change is saved and the game stays, or the game is deleted and Ana sees "No encontramos esta página"; never a game with part of its things missing

### Requirement: Failures when deleting a game
When deleting a game fails, the app SHALL delete nothing, and SHALL show "Algo salió mal. Probá de nuevo en unos minutos." on the page that
asks. Once the page has loaded, its button SHALL show that it is working and SHALL NOT send twice. When the connection drops before an
answer arrives, it SHALL show the same message, though the game may have been deleted.

#### Scenario: Deleting fails
- **WHEN** the app's database fails while Ana confirms
- **THEN** the page shows "Algo salió mal. Probá de nuevo en unos minutos.", and the game is whole

#### Scenario: The answer is lost
- **WHEN** Ana confirms, the game is deleted, the connection drops before the answer arrives, and she confirms again
- **THEN** the page first shows "Algo salió mal. Probá de nuevo en unos minutos.", and then My games opens and says "Ese juego ya no está."

#### Scenario: Pressing twice
- **WHEN** Ana taps "Borrar el juego" twice quickly on the page that asks
- **THEN** the button shows "Borrando…", and My games opens with "Borramos el juego."
