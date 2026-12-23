## MODIFIED Requirements

### Requirement: One device per link
A link SHALL work on one device only: the first where somebody confirms. If two devices
confirm at the same time, exactly one SHALL get in. The device SHALL stay in, without
confirming again, until the link is replaced, the person is removed or the game is deleted (see the data-retention spec); each visit SHALL
renew the 400 days that browsers keep it. Opening the link again there SHALL open the
participant's page. On any other device, a used link SHALL say so, ask the person to get a
new one from the organizer, by name, and show nothing else about the game or its people.
One device SHALL be able to hold several people's links, each with its own page. Signing in
or out of an account SHALL NOT affect the links a device holds.

#### Scenario: Reopen on the same device
- **WHEN** Juan confirmed on his phone, closed the browser, and opens his link again
- **THEN** his page opens without asking who he is

#### Scenario: Back after months
- **WHEN** Juan opens his link, or his page, 399 days after his last visit
- **THEN** his page opens, and his browser will keep his access for another 400 days

#### Scenario: Open on a second device
- **WHEN** Juan confirmed on his phone and opens the same link on a computer
- **THEN** the main heading is "Este link ya se usó en otro dispositivo", the page says "Cada link funciona en un solo dispositivo, para cuidar el secreto. Si querés entrar desde este, o si no fuiste vos, pedile a Ana un link nuevo.", and neither Juan's name nor the game's is shown

#### Scenario: Two devices confirm at the same time
- **WHEN** two devices with Juan's link open tap "Sí, soy yo" at the same moment
- **THEN** one opens Juan's page and the other shows "Este link ya se usó en otro dispositivo"

#### Scenario: Two people share a device
- **WHEN** Juan and Vale each confirm their own link in the same browser
- **THEN** Juan's link opens Juan's page and Vale's link opens Vale's page

#### Scenario: Signing out of an account
- **WHEN** a person who confirmed Juan's link also signs in to an account on that browser, and then signs out of it
- **THEN** Juan's link still opens his page there

### Requirement: Links that don't work
For a link that was replaced, that belonged to someone removed, whose game was deleted, that is incomplete or that
never existed, the app SHALL give the same answer, and SHALL name nobody. It SHALL give the
same answer when a device that lost its access, or never had it, opens a participant's
page.

#### Scenario: Replaced, removed or made up
- **WHEN** a device opens a replaced link, the link of someone removed, a link to a deleted game, a link with its last letter missing, or a made-up one
- **THEN** each time the main heading is "Este link no funciona" and the page says "Puede que esté incompleto, que haya uno más nuevo o que el juego se haya borrado. Fijate en tus mensajes, o preguntale a quien organiza el juego."

#### Scenario: A device that lost its access
- **WHEN** Juan's page is open on a device, Ana makes a new link for him, and that page is loaded again
- **THEN** the device shows "Este link no funciona", with no name in what the server sent

#### Scenario: Another person's page
- **WHEN** Vale's device opens the address of Juan's page
- **THEN** it shows "Este link no funciona"
