## Why

People can sign in (C1), but there is nothing to do once they're in. This change lets
an organizer create a game and say who is in it, which every later step of the MVP
(joining, wishlists, the draw) needs.

## What Changes

- **Create a game:** its name, the organizer's name, the delivery date, an optional
  suggested budget in pesos, and whether the organizer also plays (on by default;
  U2, decided 2026-12-22).
- **The game's page:** its details, who is in it, and what is missing before it can be
  played (at least 3 people playing).
- **Add people:** one field takes one name or a whole pasted list, and shows who it
  understood before adding anyone. People can be removed.
- **Edit the game's details** with the same form. Without it, a typo in the name or the
  date would stay for good, since deleting a game comes in C6. Telling people about a
  moved date, and editing after the draw, stay in C9.
- **My games** lists the account's games and offers "Crear un juego".
- **Names only, no emails.** Emailed invitations wait until after the MVP (decided
  2026-12-22), so nothing would use a participant's email yet, and the app doesn't ask
  for it. Emails in a pasted list are left out.

Not in this change:
- personal links and joining (C3), so nobody but the organizer can open a game yet;
- emails to participants, and the language for them (D16) (C15, new, after the MVP);
- dependents and guardians (C7), co-organizers (C9), deleting a game (C6);
- the tab bar from the UX overview, until a game has more than one section;
- naming the game's phase. A game stays in setup until C3 and C5 add what moves it on.

## Capabilities

### New Capabilities

- `games`: creating a game, its page, editing its details, and who may open it.
- `participants`: who is in a game: adding people one at a time or from a list, and
  removing them.

### Modified Capabilities

- `accounts`: My games lists the account's games and offers to create one.
- `localization`: dates and money are written the Argentine way.

## Non-functional needs

- **Security:** only the account that organizes a game can open or change it. Anyone
  else gets the same answer as for a game that doesn't exist. Checked on the server and
  again by the database's row-level security. A security review is required (personal
  data, untrusted input).
- **Privacy:** stores people's names, as the organizer writes them, and nothing else
  about them. No emails. Until C6 exists nothing deletes a game, so **the app must not
  be opened to real people before C6**, as the capability map already says.
- **Limits:** 20 games per account and 50 people per game, enforced on the server even
  for requests sent at the same time.
- **Accessibility:** WCAG 2.2 AA. Errors are announced and tied to their field; the
  list's preview is announced as it changes; every touch target is at least 44 × 44 px.
  Automated checks run on every page. The manual VoiceOver pass waits until after the
  MVP (T12).
- **Scale and speed:** no needs beyond the project's defaults.

## Cost

$0 a month. No new services or dependencies, and no emails.

## Impact

- **New pages:** create a game, a game's page, edit its details, add people. My games
  changes.
- **Database:** new tables for games and their members, with row-level security.
- **Docs:** `docs/product/capabilities.md` (what C2, C3 and C5 hold, new C15, U2
  decided), `docs/product/ux.md` (U2).
