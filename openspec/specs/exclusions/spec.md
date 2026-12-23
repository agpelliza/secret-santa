# exclusions Specification

## Purpose
TBD - created by archiving change profiles-and-exclusions. Update Purpose after archive.

## Requirements

### Requirement: Suggest who to separate
The organizer SHALL be able to suggest, from "A quiénes separar" on the game's page, that two
people who play, themselves included, are not drawn for each other, and to take a suggestion
back. The page SHALL say that both people see the suggestion and can remove it, and that nobody
sees what each one chooses. It SHALL list the suggestions in which both people still play, in
the order they were made, and SHALL say nothing about what anyone did with them. A pair SHALL be
the same whichever name comes first. Two names SHALL be joined with "y", or with "e" when the second starts with "i", "í",
"hi" or "hí", but not "hie". Any pair MAY be suggested, even if it leaves someone separated from everyone:
more people may still come, and the draw will say if it can't be done. Taking back a suggestion that is no longer there SHALL bring the list up to date,
with no error.

When the page is opened from drawing with the organizer's own list (see the draw spec), it SHALL say instead that the pairs count in
that draw even if someone removed them, and that both people see them. Everything else SHALL be the same,
and its way back SHALL lead there.

#### Scenario: Suggest a couple
- **WHEN** Ana opens "A quiénes separar" from the game's page, chooses Juan and Vale and taps "Sugerir"
- **THEN** the page lists "Juan y Vale" and says "Listo, sugeriste separar a Juan y Vale."

#### Scenario: Suggest yourself
- **WHEN** Ana, who plays, chooses "Ana (vos)" and Inés, and taps "Sugerir"
- **THEN** the page lists "Ana (vos) e Inés"

#### Scenario: Names that take "e"
- **WHEN** Ana suggests Juan with each of Íñigo, Hilda and Hierro
- **THEN** the page lists "Juan e Íñigo", "Juan e Hilda" and "Juan y Hierro"

#### Scenario: Separated from everyone
- **WHEN** only Ana, Juan and Vale play, and Ana suggests Juan and Vale, and then herself and Juan
- **THEN** both are listed, with no warning

#### Scenario: Take a suggestion back
- **WHEN** Ana taps "Quitar" beside "Juan y Vale"
- **THEN** the pair is no longer listed, and the page says "Quitamos la sugerencia. Si alguien ya guardó su elección, no cambia."

#### Scenario: Taken back in another tab
- **WHEN** Ana has "A quiénes separar" open in two tabs, and taps "Quitar" beside "Juan y Vale" in both
- **THEN** the second tab lists no pair and shows no error

#### Scenario: What the page explains to the organizer
- **WHEN** Ana opens "A quiénes separar"
- **THEN** it says "Sirve, por ejemplo, para una pareja. Las dos personas ven tu sugerencia y la pueden quitar. Lo que elige cada una no lo ve nadie, tampoco vos."

#### Scenario: The same person twice, or nobody
- **WHEN** Ana taps "Sugerir" with Juan chosen twice, and then with only one person chosen
- **THEN** the page shows "Elegí dos personas distintas." and then "Elegí a las dos personas.", with her choices still there, and suggests nothing

#### Scenario: Already suggested
- **WHEN** Ana suggested Juan and Vale, and then chooses Vale and Juan
- **THEN** the page says "Ya habías sugerido separar a Vale y Juan.", and lists them once

#### Scenario: Not enough people
- **WHEN** fewer than two people play and Ana opens "A quiénes separar"
- **THEN** it says "Primero agregá personas al juego.", with nothing to choose

#### Scenario: Someone left meanwhile
- **WHEN** Ana has "A quiénes separar" open in two tabs, removes Juan from the game in one, and suggests Juan and Vale in the other; and later stops playing in one, and suggests herself and Vale in the other
- **THEN** each time that tab shows "Una de esas personas ya no juega.", no longer offers the one who left, and suggests nothing

#### Scenario: Opened to decide alone
- **WHEN** Ana opens "Cambiar la lista" from the page to draw with her list
- **THEN** it says "En tu sorteo, estas parejas valen aunque alguien las haya quitado. Las dos personas las ven, como cualquier sugerencia tuya.", without what the page says otherwise, and going back opens the page to draw with her list

### Requirement: Choose who not to be drawn with
Everyone who plays, the organizer included, SHALL be able to mark, from "Con quién no querés que
te toque", the people they don't want to be drawn with. It works both ways: neither is to give to
the other. Two people are to be kept apart while the mark counts for either of them, unless the organizer
draws with their own list (see the draw spec). To everyone but the organizer, the page SHALL say that, if the draw
can't be done, the organizer sees once who is left with nobody, and may draw without counting what each person chose, which everyone's page then says.

The page SHALL list everyone else who plays, in the order of the game's list, and SHALL say
beside each person the organizer suggested, "Lo sugirió" and the organizer's name, or "Lo
sugeriste vos" to the organizer. A person decides about each of the others apart. Whether one of them counts as marked, and is
shown marked, SHALL be:

1. until the person saves with that other one on the page, whether the organizer suggests the
   two of them, as it is at each moment;
2. from then on, what the person saved about them. Suggestions made or taken back later don't
   change it.

So saving SHALL decide about everyone the page listed, and only them. That includes an organizer
who stopped playing meanwhile; someone who was removed is ignored. When saving, at least one of the
others who play at that moment SHALL be left unmarked, listed or not; if none is, nothing is
saved and the page shows the list up to date. If nobody else plays any more, nothing is saved
and the page says so, with no error. Someone leaving
later may leave everyone marked, and that SHALL change nothing. If a choice is saved in two tabs,
the last one saved SHALL stay.

#### Scenario: Mark someone
- **WHEN** Juan opens "Con quién no querés que te toque" from his page, marks Pedro and taps "Guardar"
- **THEN** his page opens with "Guardamos tu elección.", and Pedro is marked when he opens it again

#### Scenario: The organizer marks someone
- **WHEN** Ana, who plays, opens "Con quién no querés que te toque" from the game's page, marks Pedro and saves
- **THEN** the page says "Nadie ve lo que elegís.", the game's page opens with "Guardamos tu elección.", Pedro is marked when she opens it again, and "A quiénes separar" lists no pair

#### Scenario: See a suggestion
- **WHEN** Ana suggested Juan and Vale, and each of them opens the page for the first time
- **THEN** Juan has Vale marked and Vale has Juan marked, each with "Lo sugirió Ana", and nobody else is marked

#### Scenario: Remove a suggestion
- **WHEN** Ana suggested Juan and Vale, and Juan unmarks Vale and saves
- **THEN** Vale is unmarked, still with "Lo sugirió Ana", when Juan opens it again, and Vale still has Juan marked

#### Scenario: Suggested after choosing
- **WHEN** Juan saved with only Pedro marked, and Ana then suggests Juan and Vale
- **THEN** Juan has only Pedro marked, with "Lo sugirió Ana" beside Vale, and Vale, who hasn't saved, has Juan marked

#### Scenario: Suggested while choosing
- **WHEN** Juan has it open, Ana adds Luz and suggests Juan and Luz, and he then marks Pedro and saves
- **THEN** when he opens it again, Pedro is marked and so is Luz, with "Lo sugirió Ana"

#### Scenario: Taken back after choosing
- **WHEN** Ana suggested Juan and Vale, Juan saved with Vale marked, and Ana takes the suggestion back
- **THEN** Juan still has Vale marked, without "Lo sugirió Ana", and Vale, who hasn't saved, has nobody marked

#### Scenario: What the page explains
- **WHEN** Juan opens it in Ana's game
- **THEN** it says "No les vas a regalar, ni te van a regalar a vos. Nadie ve lo que elegís, tampoco Ana.", "Si desmarcás a alguien, puede que igual no te toque: la otra persona también elige." and "Si con lo que eligen todos no se puede sortear, Ana se entera, ve una vez quiénes se quedan sin nadie y puede deducir algo de lo que eligieron. También puede sortear sin tener en cuenta lo que eligió cada persona, y en ese caso la página de cada una lo dice."

#### Scenario: Everyone marked
- **WHEN** Juan marks everyone and taps "Guardar"
- **THEN** the page shows "Dejá al menos a una persona sin marcar.", with his marks still there, and what counted for him before stays

#### Scenario: Nobody else yet
- **WHEN** Ana doesn't play and Juan is the only other person in the game, and he opens it
- **THEN** it says "Todavía no hay nadie más en el juego.", with nothing to mark and no "Guardar"

#### Scenario: The list changed meanwhile
- **WHEN** Juan has it open, Ana removes Vale and adds Luz, and he then marks Vale and Pedro and saves
- **THEN** Pedro is marked and Luz isn't when he opens it again, and no error is shown

#### Scenario: The only one unmarked left meanwhile
- **WHEN** Juan has it open with Ana, Vale, Pedro and Luz, marks all but Luz, Ana removes Luz, and he then saves
- **THEN** the page shows "Dejá al menos a una persona sin marcar.", lists Ana, Vale and Pedro, all marked, and nothing is saved

#### Scenario: Everybody left meanwhile
- **WHEN** Ana doesn't play, Juan has it open with only Vale, Ana removes Vale, and he then saves
- **THEN** the page says "Todavía no hay nadie más en el juego.", with no error, and nothing is saved

#### Scenario: Everyone left is marked
- **WHEN** Juan saved with Vale marked, and then everyone else who plays leaves
- **THEN** Vale is still marked when he opens it again, with no error

### Requirement: Choices are private
What a person saved SHALL be shown and sent only to the device that saved it with their link or,
for the organizer's own, to the account that organizes the game. The app SHALL NOT show or send to
anybody else what they saved, nor whether they saved, the people concerned included. What the draw does (see the draw spec) SHALL be
the only sign of it: when the organizer tries to draw, they learn whether it can be done; the first time that it can't, they learn who is left with nobody; and
when they draw with their own list, everyone can tell that an ordinary draw couldn't be done before; and
after an ordinary draw, whoever knows a pair can tell that those two weren't kept apart. Nobody
is ever told who chose, though they may work something out. A
suggestion SHALL be shown and sent only to the organizer and to the two people it names.

After a new link (see the personal-links spec), what the person saved SHALL keep counting, and
SHALL NOT be shown or sent to the device that uses the new link. There the page SHALL show the
organizer's suggestions, as to someone who hasn't saved, and SHALL say, whether or not anything
was saved, that an earlier choice still counts until they save again. Saving there SHALL replace the earlier
choice about everyone the page listed. What was saved about an organizer who wasn't playing, and
so wasn't listed, SHALL keep counting, hidden. The page SHALL say so again while it lists anyone the person
hasn't decided about with their present link. When the app refuses to save there, its answer SHALL NOT depend on the
earlier choice, which SHALL stay.

#### Scenario: Nobody else sees a choice
- **WHEN** Ana suggested Juan and Vale, Juan unmarks Vale, marks Pedro and saves, and then Vale and Pedro open each of their pages, and Ana each of the game's
- **THEN** each looks and is sent the same as before Juan saved

#### Scenario: A suggestion stays with those it names
- **WHEN** Ana suggested Juan and Vale, and Pedro opens each of his pages
- **THEN** each looks and is sent the same as if she had suggested nothing

#### Scenario: A new link doesn't show the choice
- **WHEN** Juan saved with Pedro marked, Ana makes a new link for him, and whoever confirms it opens "Con quién no querés que te toque"
- **THEN** nobody is marked, the page says "Si alguien ya eligió con un link anterior tuyo, eso sigue valiendo hasta que guardes de nuevo.", nothing on the page nor in what the server sent says that Juan had saved, and the app still stores that Pedro is marked

#### Scenario: A new link when nothing was saved
- **WHEN** Juan never saved, Ana makes a new link for him, and he opens the page with it
- **THEN** it looks the same as in the previous scenario

#### Scenario: Choose again with a new link
- **WHEN** Juan saved with Pedro marked, uses a new link, marks Vale and saves
- **THEN** only Vale is marked when he opens it again, the page no longer mentions an earlier link, and the app no longer stores that Pedro was marked

#### Scenario: A refused choice with a new link
- **WHEN** Juan saved with Pedro marked, uses a new link, marks everyone and saves
- **THEN** the page shows "Dejá al menos a una persona sin marcar.", the same as if he had never saved, and the app still stores that Pedro is marked

#### Scenario: Opening someone else's choice
- **WHEN** Vale's device opens the address of Juan's "Con quién no querés que te toque", and the account of someone who organizes another game opens that page and "A quiénes separar" of Ana's game, and sends requests to suggest a pair in it and to take one back
- **THEN** Vale's gets "Este link no funciona" and the account "No encontramos esta página", with no name in what the server sent, and nothing changes

#### Scenario: Choosing for someone else
- **WHEN** Vale's device sends a request to change what Juan marked, or to suggest or take back a pair, and Ana sends one to change what Juan marked
- **THEN** nothing changes

#### Scenario: Another game's people
- **WHEN** Juan's device, and Ana from her own game, send requests that name a person of another game
- **THEN** nothing is saved about that person, and the answer says nothing about them

### Requirement: Exclusions follow the people
Removing a person SHALL delete what they saved and every mark and suggestion that names them.
While an organizer doesn't play, marks and suggestions that name them, and their own choice, SHALL
NOT be shown and SHALL have no effect, and SHALL be back if they play again.

#### Scenario: Remove someone excluded
- **WHEN** Juan marked Vale, Vale marked Pedro, Ana suggested Vale and Pedro, and Ana removes Vale
- **THEN** nothing about Vale is stored, and neither Juan's nor Pedro's page nor "A quiénes separar" shows her

#### Scenario: The organizer stops playing
- **WHEN** Juan marked Ana, Ana marked Pedro and suggested herself and Vale, she stops playing, Juan saves without her in the list, and she plays again
- **THEN** in between nobody's page nor "A quiénes separar" shows Ana as someone to separate, and the game's page doesn't offer her "Con quién no querés que te toque"; afterwards Juan has Ana marked, she has Pedro marked, and her suggestion is listed

#### Scenario: A suggestion not shown while the organizer didn't play
- **WHEN** Ana suggested herself and Juan and stops playing, Juan saves for the first time with only Pedro marked, and she plays again
- **THEN** when he opens it again, Pedro is marked and so is Ana, with "Lo sugirió Ana"

#### Scenario: The organizer stops playing while someone chooses
- **WHEN** Juan has the page open with Ana in the list, marks her and Pedro, Ana stops playing, he then saves, and she plays again
- **THEN** when he opens it again, Ana and Pedro are marked

#### Scenario: A new link while the organizer doesn't play
- **WHEN** Juan marked Ana, she stops playing, he uses a new link and saves there with only Pedro marked, and she plays again
- **THEN** the app still stores that Ana is marked, and on his page she isn't, Pedro is, and it says again that an earlier choice still counts

### Requirement: Failures with exclusions
When the app fails while saving, or the connection drops before an answer arrives, it SHALL
show "Algo salió mal. Probá de nuevo en unos minutos." and keep what was chosen. When a page
can't be opened, the app SHALL show its error page, with a way to try again. No failure SHALL
put a name or a choice in the log. A device that lost its access, an organizer who was signed
out, and an organizer who no longer plays SHALL get the same answers as with a profile (see the
profiles spec).

#### Scenario: Saving a choice fails
- **WHEN** the app's database fails while Juan saves his marks, and while Ana suggests a pair and takes one back
- **THEN** each time the page shows "Algo salió mal. Probá de nuevo en unos minutos.", with what they chose still there, and what was saved before is unchanged

#### Scenario: Opening the choice fails
- **WHEN** the app's database fails while Juan opens "Con quién no querés que te toque" or Ana opens "A quiénes separar"
- **THEN** the main heading is "Algo salió mal", and "Reintentar" opens the page once the database works again

#### Scenario: The connection drops while choosing
- **WHEN** the connection drops while Juan saves his marks, and he saves again once it is back
- **THEN** the page shows "Algo salió mal. Probá de nuevo en unos minutos." with his marks still there, and the second time they are saved

#### Scenario: What the log says about a choice
- **WHEN** the app's database fails while Juan saves his marks
- **THEN** the log says which step failed, and contains no name and nothing about whom he marked

#### Scenario: Losing access while choosing
- **WHEN** Juan has his choice open and Ana makes a new link for him, or Ana has "A quiénes separar" open and her account is signed out from another device, and each then saves
- **THEN** Juan sees "Este link no funciona" and Ana is taken to the sign-in page, and nothing is saved

### Requirement: Exclusions close with the draw
Once a game is drawn (see the draw spec), nobody SHALL be able to change what they chose, nor the organizer
to suggest or take back a pair. Opening "Con quién no querés que te toque" or "A quiénes separar", or
saving from a page that was already open, SHALL change nothing and SHALL open the participant's page or, for the organizer, the game's page, also when "A quiénes separar" was
opened from drawing with their own list. That page SHALL say that the draw was already done. What was saved and suggested SHALL stay stored with the game, shown to nobody.

#### Scenario: Choosing after the draw
- **WHEN** Juan has "Con quién no querés que te toque" open, Ana draws, and he then marks Pedro and saves; and he opens that page's address again
- **THEN** each time his page opens with "El sorteo ya se hizo, así que eso ya no se puede cambiar.", and what he had saved is unchanged

#### Scenario: The organizer chooses or suggests after the draw
- **WHEN** Ana has her own choice and "A quiénes separar" open, draws in another tab, and then saves the first, suggests a pair in the second and takes one back; and the same with "A quiénes separar" opened from "Cambiar la lista"
- **THEN** each time the game's page opens with "El sorteo ya se hizo, así que eso ya no se puede cambiar.", and nothing changed

#### Scenario: Choosing while the draw runs
- **WHEN** a request to save that Juan marked Vale and one to draw arrive at the same moment
- **THEN** either it was saved and they aren't drawn for each other, or it wasn't saved
