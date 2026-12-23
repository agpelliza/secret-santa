## Why

A game has its people (C2), their links (C3), and who shouldn't be drawn for whom (C4), but nobody
can be drawn yet. The draw is what the app is for, and the last of the five changes in the MVP.

## What Changes

- **The organizer runs the draw,** once at least 3 people play. Everyone gives to one person and
  receives from one, by chance, and nobody is drawn with someone they are to be kept apart from.
  Not everyone has to have joined.
- **Each person sees only who they give to.** It stays hidden until they tap, and can be hidden
  again. Nobody else sees it, the organizer included.
- **The draw is final** (decided 2026-12-23). From then on nobody can be added or removed, the
  organizer can't start or stop playing, and exclusions can't change. The app says so before drawing.
  Someone who leaves, or was forgotten, is C11; until then it takes a new game.
- **When what people chose makes the draw impossible, the app names who could be left with nobody**
  (decided 2026-12-23), so the organizer can ask for it to be reviewed, with a message ready to send. It
  doesn't say who chose what. It names people only the first time in a game: later tries say only that it still can't be
  done (decided 2026-12-23, after the spec review showed that names given each time tell who chose whom at no cost).
- **Or the organizer decides alone** (decided 2026-12-23): they draw with their own list, "A
  quiénes separar", and what each person chose doesn't count. It is offered only once the ordinary draw was tried and
  couldn't be done. Each player's page says that the organizer's list was used (decided 2026-12-23), and so does the ready message. Explaining why is up to the organizer.
- **BREAKING: C4's promise to players changes.** Its page said that nobody sees what they choose.
  Nobody is shown it, but now the page also says that the organizer finds out if the draw can't be done, is told once who is left
  with nobody, may work something out from that, and may draw without counting what each person chose.
- **A new link made after the draw shows who the person gives to** (decided 2026-12-23), so a lost
  phone isn't a dead end. If it was already seen with earlier links, the page says so.
- **The organizer tells everyone,** with a message ready for the group's chat. No emails (C15).

Not in this change:
- drawing again, replacing someone or undoing the draw (C11);
- clues (C8), and guardians who see their dependent's recipient (C7);
- emails about the draw (C15);
- showing in My games whether a game was drawn;
- a way for an admin to look at the pairs, and the record of each look (C14).

## Capabilities

### New Capabilities

- `draw`: pairing everyone in a game, and showing each person only who they give to.

### Modified Capabilities

- `games`: the game's page leads to the draw, and shows that it was done; the organizer can't start or
  stop playing afterwards.
- `participants`: nobody is added or removed after the draw.
- `personal-links`: the participant's page shows that the draw was done; making a new link says what
  it shows afterwards.
- `exclusions`: what the organizer may learn and decide when a draw is impossible; exclusions close
  with the draw.

## Non-functional needs

- **Security:** who gives to whom is the app's secret. It is kept where the server's own role can't
  read it, and is answered only to the giver's device or, for the organizer's own, their account. A
  security review is required (access, personal data).
- **Privacy:** no page, answer, address or log says who gives to whom, except to the giver after they
  tap. The organizer isn't told who has looked.
- **Accepted risk:** naming who could be left with nobody hints at what people chose. In a game of 3 or 4
  it can give it away: with 3 people, any two who are kept apart are the two named. Players are told, on the page
  where they choose, that the organizer may see those names.
- **Accepted risk** (decided 2026-12-23)**:** an organizer who means to can find out whether two people are kept apart. They add two invented people,
  open their links, and mark so that a draw is possible only if those two can be drawn for each other. If the try fails, they are kept apart,
  and the organizer can go on to another two. If it doesn't, the game is drawn for good. The app can't both respect every choice and hide whether a
  draw is possible, and limiting the tries would also stop an honest organizer who waits for people to review.
- **Accepted limit** (decided 2026-12-23)**:** the app never shows a pair to anyone but the giver, but it can't stop pairs from being worked out. The more people are kept
  apart, the fewer results are left, and whoever knows who they are can work out more than their own. In a game of 3, who one person gives to settles the
  rest, and the page that asks says so. With 4, anyone who marks two others knows every pair. An organizer can arrange it in any game, with
  suggestions, their own marks or invented people, in an ordinary draw too, and the players aren't told. It can't be prevented while the app respects what people choose.
- **Accepted risk:** when the organizer decides alone, someone can be drawn with a person they
  didn't want. An organizer who means to can make the ordinary draw impossible first. With enough pairs in the list only one result is possible (2 pairs
  are enough with 4 people), and then the organizer knows who gives to whom, though the app never shows it. It doesn't prevent this, but every player's page says that the
  organizer's list was used.
- **Accepted risk:** that line also tells every player that an ordinary draw couldn't be done before. In a small game, someone who marked nobody can work out
  that others did, or that the organizer separated them. They aren't told who. The page where players choose says beforehand that everyone will see it.
- **Accepted risk:** the organizer has everyone's links, so they can open one in a private window and
  see who that person gives to. The app can't prevent it, but it leaves a sign: the person's link
  says it was used, their page stops working or, after a new link, the page says with how many earlier links it was seen. Someone who never
  opens their link, or doesn't notice, won't find out.
- **Accepted risk:** the maintainer can read the pairs in the database. Admins may see everything
  (D2); the record of each look comes with the admin's tools (C14).
- **The app must still not be opened to real people before C6.**
- **Accessibility:** WCAG 2.2 AA. Who a person gives to is announced only after they tap. Every
  target is at least 44 × 44 px. Automated checks run on every page. The manual VoiceOver pass over the MVP's
  screens (T12) follows this change.
- **Scale and speed:** a draw for 50 people, the most in a game, answers within a second. A database test checks it.

## Cost

$0 a month. No new services, dependencies, secrets or emails.

## Impact

- **New pages:** the draw, and drawing with the organizer's own list. The game's page and the
  participant's page change once the draw is done.
- **Database:** a place of its own for the pairs, deleted with the game; when a game was drawn, and with whose list.
- **Docs:** `docs/product/brief.md` (the organizer's own list, as the exception to a draw that respects exclusions; and that pairs are never shown, but can be worked out in small or arranged games), `docs/product/capabilities.md` (S2 and the draw as decided), `docs/product/ux.md` (the draw's
  flow, S2, S3), `docs/technical-design.md` (the draw as built, the pairs' functions), `docs/product/story-map.html` (C5's status),
  `README.md` (the status, and the draw and reveal steps).
