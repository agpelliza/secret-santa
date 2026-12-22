## Why

People can join a game (C3), but can't say anything about themselves or about who they
shouldn't be drawn with. Without the first, whoever draws them has to ask around, which gives
the secret away. Without the second, couples and housemates get each other. The draw (C5)
needs the exclusions before it can run.

## What Changes

- **A profile for each person who plays.** Free text, optional: tastes, sizes, what they
  already have. Everyone in the game can read it (D4, D18).
- **Wishes.** Each with a title and one optional detail, for a price, a link or a note
  (U6, decided 2026-12-22). Web addresses in a profile or a wish can be tapped.
- **A page for each person,** opened from their name in the game's list, for the organizer and
  for participants alike.
- **Each person chooses, in private, who they don't want to be drawn with.** It works both
  ways: neither gives to the other. Nobody else sees the choice, the organizer included.
- **The organizer can separate two people too,** such as a couple who never open their links
  (decided 2026-12-22). The organizer sees only what they separated. This changes the roles
  agreed in the capability map, where only each person could choose.
- **Removing a person** also deletes their profile, their wishes and every exclusion that names them.
- **Nothing is required.** The app never shows a missing profile as something pending, nor who
  has written one.

Not in this change:
- the draw, saying that the exclusions make it impossible, and locking them once it has run
  (C5). Exclusions are saved here and do nothing yet;
- a profile that follows an account from game to game (C10);
- playing for someone else, and their profile (C7);
- the tab bar in `docs/product/ux.md`. A game has few enough pages to link from its own page
  until clues exist (C8);
- pictures, a preview of what a link leads to, and marking a wish as bought.

## Capabilities

### New Capabilities

- `profiles`: what each person tells the others: a text about themselves and their wishes.
- `exclusions`: who must not be drawn for whom, chosen by each person or by the organizer.

### Modified Capabilities

- `games`: the game's page leads to each person's page, the organizer's own profile and
  separating people.
- `participants`: removing a person deletes what they wrote too.
- `personal-links`: the participant's page leads to each person's page, their own profile and
  their exclusions.

## Non-functional needs

- **Security:** participants write and read from a link's device, checked on the server and
  again by the database. A link's device changes only its own person's profile, wishes and
  exclusions. What people write is always shown as text, and only `http` and `https` addresses
  become links. A security review is required (untrusted input, access, personal data).
- **Privacy:** profiles, wishes and exclusions are personal data that people type freely, so
  they can hold more than the app asks for. The page where they are written says who will read
  them. Who excluded whom can hurt someone, so it is sent to nobody but the person who chose
  it, and never logged. **The app must still not be opened to real people before C6.**
- **Accepted risk:** the maintainer can read exclusions in the database. Admins may see
  everything (D2), and nothing in the app shows them.
- **Accepted risk:** a web address someone writes can lead anywhere. It is shown exactly as
  typed, so people can see where it goes before they tap.
- **Accessibility:** WCAG 2.2 AA. Errors are tied to their fields, focus moves with the
  content, and every touch target is at least 44 × 44 px. Automated checks run on every page.
  The manual VoiceOver pass waits until after the MVP (T12).
- **Scale and speed:** no needs beyond the project's defaults. The limits below keep a game's
  pages small.

## Cost

$0 a month. No new services, dependencies, secrets or emails.

## Impact

- **New pages:** a person's page, one's own profile, its text, a wish, one's own exclusions,
  and separating people. The game's page and the participant's page gain ways into them.
- **Database:** each person's text, their wishes and the exclusions, all deleted with the
  person and the game.
- **Docs:** `docs/product/capabilities.md` (who may set exclusions, U6), `docs/product/ux.md`
  (no tab bar yet, U6, the flows), `docs/technical-design.md` (the tables as built, and what a
  link's device may write).
