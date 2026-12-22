## Why

An organizer can create a game and say who is in it (C2), but nobody else can open it.
This change gives each person a private link to their part of the game, which the
organizer sends however they already talk, for example by WhatsApp. The draw (C5) needs it:
it is how each person will see who they give to.

## What Changes

- **Send each person their link.** The game's page has "Mandar link" for each person. On a
  phone it opens the phone's own share menu with a message ready to send; elsewhere it
  copies the message. Sending again gives the same link until somebody uses it (decided
  2026-12-22).
- **Join with one tap.** The link asks "¿Sos Juan?". Opening it changes nothing; "Sí, soy
  yo" ties the link to that device, which stays in from then on (D10).
- **One device per link.** On any other device the link says it was already used, and to
  ask the organizer, by name, for a new one. People ask by message, not through the app
  (decided 2026-12-22).
- **A new link replaces the old one.** The old link stops working and its device loses
  access. It is the only kind of new link in this change, so each person has one device at
  a time (decided 2026-12-22).
- **The participant's page:** the game's details and everyone in it, and that the draw is
  still to come.
- **The organizer sees who has joined,** and whose link is still to be sent.
- **A dropped connection** shows a message in place and keeps what was typed, in the game's
  forms too. Until now it replaced the page with the error screen.
- **Buttons work before a page's scripts load.** Today the server refuses every form sent that
  early, sign-in included, because of a header the app sends. This change corrects the header.
- **Removing a person asks first,** in the same menu that makes a new link, since a person
  can now have access to lose.

Not in this change:
- adding a second device for the same person, and asking for a link inside the app. Both
  stay in the capability map, for C10 and C15;
- moving to an account (C10), emailed invitations and reminders (C15);
- profiles, wishes and exclusions (C4), and the draw (C5);
- a list of games for a device that only uses links. The link is their way in until the
  app can be installed (C13);
- signing a link's device out from that device. A new link does it;
- a stored or named phase. Who has joined says where the game is, and the draw (C5) is the
  first thing that changes what people can do.

## Capabilities

### New Capabilities

- `personal-links`: opening a link, confirming who you are, keeping it to one device,
  replacing it, and the page it opens.

### Modified Capabilities

- `participants`: sending each person their link; removing a person asks first.
- `games`: the game's page shows who has joined; participants have a page of their own.

## Non-functional needs

- **Security:** a link can't be guessed, and works like a password for one person's part of
  one game. The database alone is not enough to rebuild a link: that also takes a key kept
  outside it. A link's device reaches only its own person's page. Checked on the server and
  again by the database. A security review is required (access, untrusted input, personal
  data).
- **Accepted risk:** whoever taps "Sí, soy yo" first gets in, the organizer included, who
  has every unused link in hand. The real person finds out, because their link then says it
  was already used. Only an account avoids this (C10).
- **Accepted risk:** the host's own request log records the addresses people open, so for a
  while it holds links that may still be unused. Only the maintainer can read it. Avoiding it
  would take a link whose secret part the server never receives by itself, and so an extra
  step or a page that needs JavaScript.
- **Privacy:** before confirming, a link shows the person's name, the game's name and the
  organizer's name, and nothing else. Link previews show no names. Pages reached by a link
  are never cached or indexed. For each person the app newly stores whether their link was
  sent, and a hash of a random value kept by the device that used it. It doesn't store when. **The app must still not be opened to real people before C6.**
- **Accessibility:** WCAG 2.2 AA. Results are announced, focus moves with the content, and
  every touch target is at least 44 × 44 px. Automated checks run on every page. The manual
  VoiceOver pass waits until after the MVP (T12).
- **Scale and speed:** no needs beyond the project's defaults.

## Cost

$0 a month. No new services or dependencies, and no emails. One new secret in the server's
settings.

## Impact

- **New pages:** a link's page and the participant's page. The game's page changes.
- **Database:** each person gets a link, whether it was sent and, once used, its device.
- **Docs:** `docs/technical-design.md` (how links are made, what a link shows, one kind of
  new link for now, how a link's device is recognized and what it may read), `docs/product/capabilities.md` (what C3, C10 and C15 hold),
  `docs/product/ux.md` (join by link).
