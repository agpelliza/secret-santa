# draw Specification

## Purpose
Pairs everyone in a game by chance, so that each person gives to one other and nobody is drawn with
someone they are kept apart from, and shows each person only who they give to.

## Requirements

### Requirement: Run the draw
Once at least 3 people play, the game's page SHALL offer "Sortear", which opens a page that asks
first. That page SHALL say how many people play, how many of them haven't joined yet, that each
person sees only who they give to, and that afterwards nobody can be added or removed and the draw
can't be run again. When exactly 3 people play, it SHALL also say that each can work out the rest, since who one of them
gives to settles the other two. Nothing SHALL be drawn until the organizer taps "Sortear" there.

The draw SHALL give each person who plays at that moment, joined or not, exactly one other person to
give to, and each SHALL receive from exactly one. No two people who are to be kept apart (see the
exclusions spec) SHALL be drawn for each other, in either direction; what someone saved with an earlier link counts too.
Two people MAY give to each other. The result SHALL be decided by chance, and every valid result
SHALL be possible. A game whose delivery date has passed SHALL still be able to be drawn.

A game SHALL be drawn only once, also when requests arrive at the same time. Asking again SHALL
change nothing. Once the game is drawn, or while fewer than 3 people play, opening the draw's
pages or sending their forms SHALL open the game's page, which shows how the game stands, with no other message.

#### Scenario: Draw a game
- **WHEN** Ana, Juan, Vale and Pedro play, and Ana taps "Sortear" on the game's page and then on the page that asks
- **THEN** the game's page opens with "¡Listo, ya está el sorteo!", and each of the four gives to one of the others and receives from one

#### Scenario: What the page says first
- **WHEN** Ana, Juan, Vale and Pedro play, only Juan has joined, and Ana opens "Sortear"
- **THEN** the page says "Juegan 4 personas. El sorteo respeta lo que eligió cada una.", "Todavía no entraron 2 personas. Participan igual, y van a ver a quién le regalan cuando entren con su link.", "Cada persona ve solo a quién le regala. Nadie ve el resto, tampoco vos." and "Después no vas a poder agregar ni quitar personas, ni sortear de nuevo.", and nothing is drawn yet

#### Scenario: Everyone has joined
- **WHEN** everyone but Ana has joined and Ana opens "Sortear"
- **THEN** the page says nothing about people who haven't joined

#### Scenario: Three people play
- **WHEN** Ana, Juan and Vale play and she opens "Sortear", and then again once Pedro plays too
- **THEN** the first time the page also says "Como son 3, al ver a quién le regala cada persona puede deducir el resto.", and the second it doesn't

#### Scenario: One person hasn't joined
- **WHEN** everyone but Ana and Pedro has joined and Ana opens "Sortear"
- **THEN** the page says "Todavía no entró 1 persona. Participa igual, y va a ver a quién le regala cuando entre con su link."

#### Scenario: Not enough people yet
- **WHEN** 2 people play and Ana opens the game, and also opens the draw's address directly
- **THEN** the game's page offers no "Sortear", and the address opens the game's page

#### Scenario: Someone left before drawing
- **WHEN** 3 people play, Ana has the page that asks open, removes Juan in another tab, and taps "Sortear"
- **THEN** the game's page opens with "Hacen falta al menos 3 para jugar.", and nothing is drawn

#### Scenario: An organizer who doesn't play
- **WHEN** Ana doesn't play, Juan, Vale and Pedro do, and Ana draws
- **THEN** each of the three gives to one of the others, nobody gives to Ana, and her page says that the draw is done and offers "Avisarles a todos" but not "Ver a quién le regalás"

#### Scenario: Kept apart
- **WHEN** Ana, Juan, Vale and Pedro play, Juan marked Vale, and the game is drawn, many times over
- **THEN** Juan never gives to Vale and Vale never gives to Juan

#### Scenario: A choice made with an earlier link counts
- **WHEN** Juan marked Vale, Ana made him a new link, he saved nothing with it, and the game is drawn, many times over
- **THEN** Juan and Vale are never drawn for each other

#### Scenario: Chance decides
- **WHEN** the same four people, with nobody kept apart, are drawn many times over
- **THEN** each of the 9 possible results comes up, and none much more often than the others

#### Scenario: Drawn at the same time
- **WHEN** 5 requests to draw the same game arrive at the same moment
- **THEN** the game has one result, which none of the others changed, and every answer opens the game's page

#### Scenario: Drawn in another tab
- **WHEN** Ana has the page that asks open in two tabs, draws in one, and taps "Sortear" in the other
- **THEN** the second tab opens the game's page, with no error, and everyone still gives to the same person

#### Scenario: Going back after drawing
- **WHEN** Ana draws, goes back in the browser, and also opens the address to draw with her list
- **THEN** each time the game's page opens, with "El sorteo ya está hecho." and no other message

#### Scenario: After the delivery date
- **WHEN** the delivery date was yesterday and Ana draws
- **THEN** the game is drawn

### Requirement: Say when the draw can't be done
When no valid result exists, the app SHALL draw nothing and SHALL say that it can't be done with what
each person chose. The first time in a game, it SHALL name everyone who can be left with nobody to give to when as many people as
possible are given someone, in the order of the game's list. That is always at least one person. It SHALL say that the cause may
be what they chose, what someone else chose or the organizer's suggestions, and that the app won't give other names in this game. It SHALL NOT say who anyone
chose or suggested, nor who chose.

From then on, a draw that can't be done SHALL say only that it still can't, and show again the names said the first time, without
those of people who were removed since, nor the organizer if they no longer play. If several were named then and only one is left, it SHALL say
that this one was among those who could be left with nobody, not that they were. What that answer contains SHALL NOT depend on what the others chose since. That it
can't be done is itself something the organizer learns, and an organizer can arrange a game so that it says whether two people are kept
apart: this is accepted (see the proposal). The page that asks SHALL show the
names said the first time too, each time it is opened.

When no valid result exists and the organizer's suggestions, with what the organizer chose if they play, are enough by themselves to make it impossible,
the app SHALL go by those alone. Every suggestion counts here, also one that both people removed, so that the answer doesn't say that they did. When
a valid result exists, the game SHALL be drawn, whatever was suggested. It SHALL go by the suggestions
alone if they are enough, and say "No se puede sortear con tus sugerencias."; and otherwise by both, and say "No se puede sortear con tus sugerencias y lo que elegiste vos." It SHALL name
people as if nothing else had been chosen. This SHALL NOT count as the first time, and SHALL happen each time.

Except in that last case, the page SHALL offer a message that asks to review the choice, for the people named or for the whole group. It names nobody, and the
app SHALL hand it over like a link's: by the device's share menu; or else copied, saying so; or else shown to
copy by hand. In every case the page SHALL lead to "A quiénes separar", to "Con quién no querés que te toque" if the
organizer plays, and to drawing with the organizer's own list (see below). "Probar de nuevo", in place of "Sortear", SHALL try again. The app SHALL say whether
the draw can be done only when the organizer tries to draw, never before.

#### Scenario: One person is left with nobody
- **WHEN** Ana, Juan, Vale, Pedro and Luz play, the other four each marked Pedro, and Ana taps "Sortear"
- **THEN** the page says "No se puede sortear con lo que eligió cada persona.", "Pedro se queda sin nadie a quien regalarle." and "Puede ser por lo que eligió, por lo que eligió otra persona o por tus sugerencias. En este juego no te vamos a decir otros nombres, para cuidar lo que eligió cada persona.", and nothing is drawn

#### Scenario: Several people could be left with nobody
- **WHEN** Ana, Juan and Vale play, Juan marked Vale, and Ana taps "Sortear"
- **THEN** the page says "Alguna de estas personas se queda sin nadie a quien regalarle: Juan y Vale." and "Puede ser por lo que eligieron, por lo que eligió otra persona o por tus sugerencias. En este juego no te vamos a decir otros nombres, para cuidar lo que eligió cada persona."

#### Scenario: It still can't be done
- **WHEN** Ana, Juan, Vale and Pedro play, the other three each marked Pedro, Ana tried to draw, everyone unmarks him, Juan, Vale and Pedro all mark each other, and she taps "Probar de nuevo"
- **THEN** the page says "Todavía no se puede sortear con lo que eligió cada persona." and "La primera vez, Pedro se quedaba sin nadie a quien regalarle.", and names nobody else

#### Scenario: Someone named was removed
- **WHEN** the draw couldn't be done and the page named Pedro, Ana removes him, and the draw still can't be done
- **THEN** the page says "Todavía no se puede sortear con lo que eligió cada persona." and names nobody

#### Scenario: Several were named
- **WHEN** Ana, Juan and Vale play, Juan marked Vale, the draw couldn't be done, and Ana taps "Probar de nuevo"; and then Ana, Juan and Vale play in another game, Juan marked Ana, the draw couldn't be done, Ana stops playing, Pedro is added, Juan, Vale and Pedro are all kept apart by their own choice, and she taps it
- **THEN** the first page says "La primera vez, alguna de estas personas se quedaba sin nadie a quien regalarle: Juan y Vale.", and the second says "La primera vez, Juan era una de las personas que podían quedarse sin nadie a quien regalarle."

#### Scenario: A removed suggestion
- **WHEN** Ana, Juan and Vale play, Ana suggested Juan and Vale, both removed it, and she taps "Sortear"; and in another game the same happens and Juan also marked Ana
- **THEN** the first game is drawn, and in the second the page says "No se puede sortear con tus sugerencias." and names "Juan y Vale"

#### Scenario: The suggestions are enough without the organizer's own choice
- **WHEN** Ana, Juan, Vale and Pedro play, Ana suggested separating Juan from everyone, she also marked Vale, and she taps "Sortear"
- **THEN** the page says "No se puede sortear con tus sugerencias.", without "lo que elegiste vos", and names only Juan

#### Scenario: A large group kept apart
- **WHEN** 10 people play, 6 of them are all kept apart from each other, and Ana taps "Sortear"
- **THEN** the page names those 6 and nobody else

#### Scenario: The organizer is one of them
- **WHEN** Ana, Juan and Vale play, Juan marked Ana, and she taps "Sortear"
- **THEN** the page names "Ana (vos) y Juan"

#### Scenario: The organizer made it impossible
- **WHEN** Ana, Juan and Vale play, Ana marked Juan, and she taps "Sortear"; and in another game Ana doesn't play, Juan, Vale and Pedro do, she suggested Juan and Vale, and she taps it
- **THEN** the first page says "No se puede sortear con tus sugerencias y lo que elegiste vos." and names "Ana (vos) y Juan", and the second says "No se puede sortear con tus sugerencias." and names "Juan y Vale"; both lead to what she can change, and neither offers a message for the others

#### Scenario: Made impossible on purpose
- **WHEN** Ana, Juan, Vale and Pedro play, Ana adds Luz and suggests separating her from everyone, and taps "Sortear", first when nobody chose anything, and then after Juan marked Vale
- **THEN** both times the page names only Luz, and what Ana is sent is the same

#### Scenario: Trying again to find out
- **WHEN** Ana added Luz, Leo and Paz, opened their links herself and, as Luz and as Leo, marked everyone but Paz; she tries to draw, and then again after each of many changes to her suggestions
- **THEN** no try draws and, after the first, what she is sent never depends on whom Juan, Vale and Pedro marked

#### Scenario: A game arranged to ask about two people
- **WHEN** Ana, Juan, Vale and Pedro play, Ana added Luz and Leo and, with their links, marked each other, Juan and Vale as each of them, and she taps "Sortear", in one game where Juan marked Vale and in another where nobody else chose anything
- **THEN** the first can't be done, which tells her that they are kept apart, and the second is drawn for good, with Juan and Vale giving to each other, which she can work out

#### Scenario: Nothing says who chose
- **WHEN** Ana, Juan and Vale play, and in one game Juan marked Vale, in another Vale marked Juan, and in another both did
- **THEN** what Ana is sent when she taps "Sortear" is the same in the three

#### Scenario: Ask them to review it
- **WHEN** the draw can't be done, and Ana taps "Mandar mensaje" on a device with a share menu, on one that only copies, and on one that can do neither
- **THEN** the message is "Hola. Todavía no puedo hacer el sorteo de «Navidad en familia», porque con lo que eligió cada persona alguien se queda sin nadie a quien regalarle. ¿Podés abrir tu link y revisar «Con quién no querés que te toque»?", and it is shared, copied with "Copiamos el mensaje. Pegalo donde quieras mandarlo.", and shown under "Copiá este mensaje y mandalo:"

#### Scenario: Draw once it was reviewed
- **WHEN** the draw couldn't be done because Juan marked Vale, he unmarks her, and Ana taps "Probar de nuevo"
- **THEN** the game is drawn

#### Scenario: No hint before trying
- **WHEN** Juan marked Vale in a game of 3, and Ana opens the game's page, the page that asks and the one to draw with her list
- **THEN** each looks and is sent the same as if nobody had marked anyone

### Requirement: Draw with the organizer's own list
When the draw can't be done with what each person chose, the organizer SHALL be able to draw with their
own list instead: only the pairs in "A quiénes separar" at that moment are kept apart, and what each person saved,
the organizer included, doesn't count. This SHALL be possible once an ordinary draw of the game was tried and
couldn't be done, from then on and whatever changes later; the page that asks SHALL then lead to it each time it is opened. Before that, its
address SHALL open the page that asks, and a request to draw with the list SHALL draw nothing.

The page SHALL say that only the list counts, show the pairs or say that there are none, lead to changing them
and back, and suggest trying the ordinary draw first if someone changed what they chose. It SHALL say
that each person will see on their page that the organizer's list was used, that the organizer should tell them why, and that the draw can't be run again. The app SHALL NOT say
there whether the ordinary draw can be done by then. If the list itself makes the draw impossible,
the app SHALL draw nothing and name people by the same rule, going only by the list. It SHALL do so each time, and this SHALL NOT count
as the first time that names are said in the game. Everything else SHALL be as in any draw.

Afterwards the game's page SHALL say to the organizer that they drew with their list, and the message for
the group SHALL say it. Each participant's page SHALL say it too, before and after they see who they give to, each time it is opened, also to
someone who joins later or uses a new link. It SHALL NOT show or send the list, nor who was named when the draw couldn't be done. That
an ordinary draw couldn't be done before can be told from it, and is accepted (see the proposal). After any other draw
it SHALL say nothing about it, nor about any try that failed.

#### Scenario: Decide alone
- **WHEN** Ana, Juan and Vale play, Juan marked Vale, the draw couldn't be done, and Ana opens "Sortear con mi lista" with no pairs in it
- **THEN** the page says "Se tiene en cuenta solo tu lista, no lo que eligió cada persona. A alguien le puede tocar una persona que no quería.", "Tu lista está vacía: a cualquiera le puede tocar cualquiera.", "Si alguien cambió lo que eligió, probá antes el sorteo común." and "Cada persona va a ver en su página que sorteaste con tu lista. Contales vos por qué.", and tapping "Sortear con mi lista" draws the game

#### Scenario: Only the list counts
- **WHEN** Ana, Juan, Vale and Pedro play, all three others marked Pedro, Ana suggested Juan and Vale, both removed it, and she draws with her list, many times over
- **THEN** Juan and Vale are never drawn for each other, and Pedro always gives to someone and receives from someone

#### Scenario: Change the list on the way
- **WHEN** Ana opens "Cambiar la lista" from there, suggests Ana and Pedro, and goes back
- **THEN** the page to draw with her list opens, and shows "Ana (vos) y Pedro"

#### Scenario: The list changed in another tab
- **WHEN** Ana has the page to draw with her list open, takes back Juan and Vale in another tab, and taps "Sortear con mi lista" in the first, many times over
- **THEN** each time the game is drawn, and Juan and Vale are sometimes drawn for each other

#### Scenario: Before an ordinary draw was tried
- **WHEN** Juan marked Vale in a game of 3, Ana hasn't tried to draw, and she opens the address to draw with her list and sends the request to
- **THEN** each time the page that asks opens, says nothing about the list nor about whether a draw can be done, and nothing is drawn

#### Scenario: Come back another day
- **WHEN** the draw couldn't be done, and Ana leaves and opens "Sortear" from the game's page again, whether or not Juan has unmarked Vale since
- **THEN** the page that asks is the same both times, says "La última vez no se pudo sortear.", shows the names said the first time, and leads to "Sortear con mi lista"

#### Scenario: Come back with no names stored
- **WHEN** the only draw Ana tried couldn't be done because of her own suggestions, and she opens "Sortear" from the game's page again
- **THEN** the page that asks says "La última vez no se pudo sortear.", names nobody, and leads to "Sortear con mi lista"

#### Scenario: The list can't be done either
- **WHEN** Ana, Juan and Vale play, Ana suggested Juan and Vale, the draw couldn't be done, and she taps "Sortear con mi lista" twice
- **THEN** both times the page says "Con tu lista no se puede sortear." and "Alguna de estas personas se queda sin nadie a quien regalarle: Juan y Vale.", and nothing is drawn

#### Scenario: Everyone is told
- **WHEN** Ana drew with her list, with Vale and Pedro in it, and she and Juan each open their page, and Pedro joins afterwards and opens his
- **THEN** hers says "Sorteaste con tu lista, sin tener en cuenta lo que eligió cada persona. Cada persona lo ve en su página.", and Juan's and Pedro's say "Ana sorteó con su propia lista, sin tener en cuenta lo que eligió cada persona.", before and after they tap "Ver a quién le regalás"

#### Scenario: The list stays with those it names
- **WHEN** Ana drew with her list, with Vale and Pedro in it, and Juan opens his page
- **THEN** nothing on it, nor in what the server sent for it, says that Vale and Pedro were in the list

#### Scenario: Nothing to tell after an ordinary draw
- **WHEN** the draw couldn't be done, Juan unmarked Vale, Ana drew with "Probar de nuevo", and Juan opens his page
- **THEN** nothing on it, nor in what the server sent for it, says that the draw couldn't be done before or that Ana has a list

### Requirement: Reveal who you give to
Once the game is drawn, everyone who plays SHALL be able to see who they give to: a participant on their
own page and the organizer on the game's page. It SHALL be hidden until they tap "Ver a quién le
regalás", with a warning to mind who else is looking at the screen. Until then, nothing on the page nor
in what the server sent SHALL say who it is. After the tap the page SHALL show the name, lead to that person's
profile, and offer "Ocultar". It SHALL be hidden again when the page is opened or loaded again,
and when the person goes to another page and comes back. If they tapped before the page's scripts loaded, loading it again MAY send
the tap again, as browsers do with any form; opening the page from its address or from the link SHALL hide it. It SHALL be read to a screen reader only after the tap.
They SHALL be able to see it as often as they like.

#### Scenario: Reveal it
- **WHEN** the game is drawn, Juan gives to Vale, and he opens his page and taps "Ver a quién le regalás"
- **THEN** the page said "El sorteo ya está hecho." and "Cuidá que nadie más mire tu pantalla.", and now says "Le regalás a" and "Vale", with "Ver su perfil" and "Ocultar"

#### Scenario: The organizer reveals theirs
- **WHEN** Ana plays, the game is drawn, and she taps "Ver a quién le regalás" on the game's page
- **THEN** it shows who she gives to, and nobody else's

#### Scenario: Open their profile
- **WHEN** Juan sees that he gives to Vale and taps "Ver su perfil", and then goes back
- **THEN** her profile opens, and on his page who he gives to is hidden again

#### Scenario: Hide it
- **WHEN** Juan sees that he gives to Vale and taps "Ocultar", and later opens his page again
- **THEN** each time it is hidden, with "Ver a quién le regalás" to see it again, and it is still Vale

#### Scenario: Reveal before the scripts load
- **WHEN** Juan taps "Ver a quién le regalás" with the browser's scripts turned off, then "Ocultar", then the first again, and then opens his link
- **THEN** the name shows, is hidden, shows again, and is hidden

#### Scenario: Nothing is sent before the tap
- **WHEN** Juan gives to Vale in one game, and to Pedro in another with the same people, and he opens his page in each without tapping
- **THEN** both look and are sent the same, except for what always differs between two games

#### Scenario: Join after the draw
- **WHEN** Vale hadn't joined when the game was drawn, and she then opens her link and confirms who she is
- **THEN** the question she confirmed said nothing about the draw, and her page lets her see who she gives to

#### Scenario: The organizer's new name
- **WHEN** Juan gives to Ana, and after the draw she changes her name in the game to "Anita"
- **THEN** he sees "Anita" when he taps

### Requirement: Nobody sees anyone else's
Who gives to whom SHALL be shown and sent only to the giver: on the device that holds their link or, for the
organizer's own, in the account that organizes the game. Nobody else SHALL be shown, sent or able to ask for it, the
organizer and the person who receives included. The organizer SHALL NOT be told who has looked. No address and no log SHALL
say who anyone gives to.

#### Scenario: The organizer opens everything
- **WHEN** Juan gives to Vale in one game, and to Pedro in another with the same people, where Ana gives to the same person, and she opens every page of each, with Juan's options, without tapping on hers
- **THEN** each page looks and is sent the same in both, except for what always differs between two games

#### Scenario: Asking for someone else's
- **WHEN** Vale's device, Ana's account, another account and a device with no link each send the request that shows who Juan gives to
- **THEN** none of them gets a name

#### Scenario: Another account draws
- **WHEN** someone who organizes another game opens the draw's pages of Ana's game and sends the requests to draw it, and Juan's device sends them too
- **THEN** the account gets "No encontramos esta página", Juan's device is taken to the sign-in page, and nothing is drawn

#### Scenario: Who has looked stays private
- **WHEN** Juan sees who he gives to, and Vale doesn't
- **THEN** nothing on the organizer's pages, nor on the others', changes

#### Scenario: What the log says about a draw
- **WHEN** the app's database fails while Ana draws, and while Juan asks to see who he gives to
- **THEN** the log says which step failed, and contains no name and nobody's id

### Requirement: A new link after the draw
A new link made after the draw (see the personal-links spec) SHALL show who the person gives to, like
the one before. If who they give to was already seen with an earlier link, the page opened with the new one SHALL say
so, before and after the tap, each time, and with how many earlier links if there were several. If it wasn't, the page SHALL say nothing. What the page says SHALL NOT
depend on who saw it, which the app doesn't know. The organizer SHALL NOT be told that it was seen.

#### Scenario: A lost phone
- **WHEN** Juan saw who he gives to, Ana makes a new link for him, and he confirms it on another phone
- **THEN** he sees the same person there, his page also says "Alguien ya vio a quién le regalás con un link anterior tuyo. Si no fuiste vos, otra persona lo sabe.", and the old phone shows "Este link no funciona"

#### Scenario: Somebody looked before the person joined
- **WHEN** Vale hadn't joined, another device confirmed her link and saw who she gives to, Ana makes a new link, and Vale confirms it
- **THEN** her page says "Alguien ya vio a quién le regalás con un link anterior tuyo. Si no fuiste vos, otra persona lo sabe."

#### Scenario: Not seen yet
- **WHEN** Juan joined and didn't tap to see who he gives to, Ana makes a new link for him, and he confirms it
- **THEN** his page says nothing about an earlier link, also after he taps

#### Scenario: A second new link
- **WHEN** it was seen with Juan's first link, not with his second, and he confirms a third
- **THEN** his page says "Alguien ya vio a quién le regalás con un link anterior tuyo. Si no fuiste vos, otra persona lo sabe."

#### Scenario: Somebody looked with a link in between
- **WHEN** Juan saw who he gives to and lost his phone, somebody else confirmed his second link and saw it too, and he confirms a third
- **THEN** his page says "Ya se vio a quién le regalás con 2 links anteriores tuyos. Si no los usaste todos vos, otra persona lo sabe."

### Requirement: Tell everyone
After the draw, the game's page SHALL offer the organizer a message for everyone, which holds no link and
names nobody, and SHALL hand it over as when asking to review a choice. Closing the share menu SHALL change nothing. People who
haven't joined SHALL still be able to be sent their link from their row.

#### Scenario: Send the news
- **WHEN** the game is drawn and Ana taps "Avisarles a todos"
- **THEN** the message is "¡Ya está el sorteo de «Navidad en familia»! Abrí tu link de siempre para ver a quién le regalás."

#### Scenario: Send the news after deciding alone
- **WHEN** Ana drew with her list and taps "Avisarles a todos"
- **THEN** the message is "¡Ya está el sorteo de «Navidad en familia»! Esta vez decidí yo a quiénes separar, sin tener en cuenta lo que eligió cada persona. Abrí tu link de siempre para ver a quién le regalás."

#### Scenario: Close the share menu
- **WHEN** Ana opens the share menu with the news and closes it without choosing anything
- **THEN** the page stays as it was, with no error

#### Scenario: Someone who hasn't joined
- **WHEN** the game is drawn and Vale hasn't joined
- **THEN** her row still has "Mandar link", which sends her link as before

### Requirement: Failures with the draw
When the app fails while drawing or showing who someone gives to, or the connection drops before an
answer arrives, the page SHALL show "Algo salió mal. Probá de nuevo en unos minutos." A draw that failed SHALL leave the game
as it was, never half drawn. If the draw was made but its answer was lost, trying again SHALL open the
game's page, with the same result. Once a page has loaded, its button SHALL show that it is working. When
a page can't be opened, the app SHALL show its error page, with a way to try again. A device that lost its access, or
an organizer who was signed out, SHALL get the same answers as with a profile (see the profiles spec).

#### Scenario: Drawing fails
- **WHEN** the app's database fails while Ana taps "Sortear", and while she taps "Sortear con mi lista"
- **THEN** each time the page shows "Algo salió mal. Probá de nuevo en unos minutos.", nobody has anyone to give to, and she can draw once the database works again

#### Scenario: The answer is lost while drawing
- **WHEN** the connection drops after Ana's request to draw arrived and before its answer does, and she taps "Sortear" again once it is back
- **THEN** the page first shows "Algo salió mal. Probá de nuevo en unos minutos.", then the game's page opens, and nobody's recipient changed in between

#### Scenario: Revealing fails
- **WHEN** the app's database fails, and then the connection drops, while Juan taps "Ver a quién le regalás"
- **THEN** each time his page shows "Algo salió mal. Probá de nuevo en unos minutos." and no name, and he can see it once it works again

#### Scenario: Pressing draw twice
- **WHEN** Ana taps "Sortear" twice quickly on the page that asks
- **THEN** the button shows "Sorteando…", and the game is drawn once

#### Scenario: Opening the draw fails
- **WHEN** the app's database fails while Ana opens the page that asks, or the one to draw with her list
- **THEN** the main heading is "Algo salió mal", and "Reintentar" opens the page once the database works again

#### Scenario: Losing access
- **WHEN** Juan has his page open and Ana makes a new link for him, or Ana has the page that asks open and her account is signed out from another device, and he then taps "Ver a quién le regalás" and she "Sortear"
- **THEN** Juan sees "Este link no funciona", Ana is taken to the sign-in page, no name is sent and nothing is drawn
