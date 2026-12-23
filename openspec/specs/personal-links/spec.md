# personal-links Specification

## Purpose
Gives each person in a game a private link to their part of it, with no sign-in, and
keeps each link to the one device where the person confirms who they are.

## Requirements

### Requirement: Confirm who you are
Opening an unused link SHALL ask "¿Sos Juan?", with the person's name, and say who invited
them and to which game, and that the link will work only on this device. It SHALL offer
"Sí, soy yo" and "No soy yo". It SHALL show nothing
else about the game or its people. Opening the page SHALL change nothing, however many
times and by whomever it is opened. "Sí, soy yo" SHALL tie the link to that device and
open the participant's page, whose address SHALL NOT contain the link. "No soy yo" SHALL
change nothing, and say whose link it is and to ask the organizer, by name, for one's own.
On a device signed in to the account that organizes the game, unless that device already
holds the link, a link SHALL NOT offer "Sí, soy yo", used or not: it SHALL say that the link is for that person, or that it was already used, and offer the
way back to the game. "Sí, soy yo" SHALL work before the page's scripts have loaded.

#### Scenario: Yes, it's me
- **WHEN** Juan opens his unused link and taps "Sí, soy yo"
- **THEN** his page opens with the game's name as its main heading and "¡Listo, ya estás en el juego!", and the page's address doesn't contain the link

#### Scenario: What an unused link shows
- **WHEN** a device opens Juan's unused link to Ana's game "Navidad en familia", which also has Vale in it
- **THEN** the main heading is "¿Sos Juan?", the page says "Ana te invitó a jugar al amigo invisible en «Navidad en familia»." and "Tu link va a funcionar solo en este dispositivo. Entrá desde el que usás siempre.", and Vale's name, the date and the budget are nowhere in what the server sent

#### Scenario: A message app opens the link for a preview
- **WHEN** a message app's server opens Juan's link to build a preview, and Juan then opens it
- **THEN** the preview's title is "Amigo invisible" and has nobody's name, and Juan is still asked "¿Sos Juan?" and can confirm

#### Scenario: This isn't me
- **WHEN** a person opens Juan's link and taps "No soy yo"
- **THEN** the main heading is "Este link es de Juan", the page says "Pedile el tuyo a Ana.", "Volver" goes back to the question, and Juan can still use his link

#### Scenario: The organizer opens a person's link
- **WHEN** Ana, signed in on her device, opens the link she made for Juan
- **THEN** the main heading is "Este link es para Juan", the page says "Si lo usás vos, no le va a servir.", offers "Volver al juego" and not "Sí, soy yo", and Juan can still use his link

#### Scenario: The organizer opens a used link
- **WHEN** somebody confirmed Juan's link, and Ana, signed in on her device, opens it
- **THEN** the main heading is "Este link es para Juan", the page says "Ya se usó para entrar. Si no fue Juan, hacele un link nuevo desde el juego.", and offers "Volver al juego"

#### Scenario: Confirm before the scripts load
- **WHEN** Juan taps "Sí, soy yo" on a slow phone, before any of the page's scripts have loaded
- **THEN** his page opens

#### Scenario: The organizer sends the confirmation directly
- **WHEN** a device signed in as Ana sends the request to confirm as Juan without the page's button
- **THEN** the link stays unused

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

### Requirement: Links opened inside another app
Some apps open links in a browser of their own, which the person can't get back to. When the
app recognizes the one in Instagram, Facebook, Messenger or TikTok, the question SHALL
advise opening the link in the phone's browser first, and offer to copy it. If it can't copy
it, it SHALL show the link so the person can copy it by hand. The person
SHALL still be able to confirm there.

#### Scenario: Opened inside Instagram
- **WHEN** Juan opens his link in Instagram's own browser
- **THEN** the page also says "Abriste el link adentro de otra app. Para que el juego te quede guardado, abrilo en Chrome o Safari.", with "Copiar link", which copies it and says "Copiamos el link. Pegalo en Chrome o Safari.", and "Sí, soy yo" still works

#### Scenario: The link can't be copied
- **WHEN** Juan taps "Copiar link" in a browser that doesn't let the page copy
- **THEN** the page shows "Copiá este link y abrilo en Chrome o Safari:" and the link, ready to select

#### Scenario: Opened in a phone's browser
- **WHEN** Juan opens his link in Chrome or Safari
- **THEN** that advice isn't shown

### Requirement: Links stay private
Pages reached by a link SHALL NOT be cached or indexed, and SHALL NOT tell other sites their
address. The app's logs SHALL NOT contain a link or a person's name.

#### Scenario: What the server answers
- **WHEN** a device opens a link and then the participant's page
- **THEN** both answers say not to store them, not to index them, and to tell no other site the address the person came from

#### Scenario: A failure is logged
- **WHEN** the app's database fails while Juan confirms his link
- **THEN** the log says which step failed, and contains neither the link nor his name

### Requirement: Failures with a link
When the app fails while someone confirms, it SHALL leave the link as it was and show
"Algo salió mal. Probá de nuevo en unos minutos." with the question still there. It SHALL show
the same when the connection drops before an answer arrives. When a
link or a participant's page can't be opened, the app SHALL show its error page, with a way
to try again. Once the page has loaded, "Sí, soy yo" SHALL show that it is working. A link
SHALL NOT be used up by a device that didn't get in: confirming again from the same device
SHALL open the page. A browser that keeps no cookies SHALL leave the link unused, and the page
SHALL say what to do instead.

#### Scenario: Confirming fails
- **WHEN** the app's database fails while Juan taps "Sí, soy yo"
- **THEN** the page shows "Algo salió mal. Probá de nuevo en unos minutos.", and he can confirm once the database works again

#### Scenario: Opening a link fails
- **WHEN** the app's database fails while Juan opens his link, or the address of his page
- **THEN** each time the main heading is "Algo salió mal", and "Reintentar" opens it once the database works again

#### Scenario: Tapping yes twice
- **WHEN** Juan taps "Sí, soy yo" twice quickly
- **THEN** the button shows "Entrando…", and his page opens

#### Scenario: The answer is lost on the way
- **WHEN** Juan taps "Sí, soy yo" and the connection drops before the answer arrives
- **THEN** the page shows "Algo salió mal. Probá de nuevo en unos minutos." with the question still there, and his page opens if he taps again or opens the link again on that device

#### Scenario: A browser that keeps no cookies
- **WHEN** Juan taps "Sí, soy yo" in a browser that blocks cookies
- **THEN** the page shows "No pudimos guardar tu lugar en este navegador. Volvé a abrir el link, o abrilo en otro navegador.", and the link still works on another device
