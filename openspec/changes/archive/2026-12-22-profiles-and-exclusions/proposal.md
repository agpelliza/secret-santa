## Why

People can join a game (C3), but can't say anything about themselves or about who they
shouldn't be drawn with. Without the first, whoever draws them has to ask around, which gives
the secret away. Without the second, couples and housemates get each other. The draw (C5)
needs the exclusions before it can run.

## What Changes

- **A profile for each person who plays.** Free text, optional: tastes, sizes, what they
  already have. Everyone in the game can read it (D4, D18).
- **Wishes.** Each with a title and one optional detail, for a price, a link or a note
  (U6, decided 2026-12-22). Web addresses in a profile or in
  a wish's detail can be tapped.
- **A page for each person,** opened from their name in the game's list, for the organizer and
  for participants alike.
- **The organizer suggests who to separate,** such as a couple, from what they know of the group.
  Both people see the suggestion, and it counts for each of them until they decide on it
  themselves, so it also covers people who never open their link (decided 2026-12-22).
- **Each person has the last word, in private.** They can add people they don't want to be drawn
  with, and remove what the organizer suggested. It works both ways, and two people stay apart
  while either of them wants it. Nobody else sees what a person saved, nor whether they did, the
  organizer included. This changes the capability map, where only each person could choose.
- **A new link doesn't show the earlier choice,** which keeps counting. Otherwise an organizer
  could read it by making a new link and opening it themselves.
- **Removing a person** also deletes their profile, their wishes, what they chose and every
  exclusion that names them.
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
- `exclusions`: who must not be drawn for whom, suggested by the organizer and chosen by each
  person.

### Modified Capabilities

- `games`: the game's page leads to each person's page, the organizer's own profile
  and choice, and suggesting who to separate.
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
  them. Who excluded whom can hurt someone, so what a person chose is sent only to the
  device or the account that chose it, and never logged. **The app must still not be opened to real people before C6.**
- **Accepted risk:** the maintainer can read exclusions in the database. Admins may see
  everything (D2), and nothing in the app shows them.
- **Accepted risk:** whoever holds a person's link can choose for them, as they can already open
  their page (C3). An organizer who makes a new link and uses it can replace a choice, without
  seeing what it was. The real person finds out, because their page stops working.
- **Accepted risk:** a suggestion tells both people what the organizer thinks. The page says that
  they see it before the organizer suggests anything.
- **Accepted risk:** a web address someone writes can lead anywhere. It is shown exactly as
  typed, so people can see where it goes before they tap.
- **Accessibility:** WCAG 2.2 AA. Errors are tied to their fields, focus moves with the
  content, and every touch target is at least 44 × 44 px. Automated checks run on every page.
  The manual VoiceOver pass waits until after the MVP (T12).
- **Scale and speed:** no needs beyond the project's defaults. A game has at most 50 people, so at
  most 1,225 suggested pairs, and a profile at most 20 wishes.

## Cost

$0 a month. No new services, dependencies, secrets or emails.

## Impact

- **New pages:** a person's page, one's own profile, its text, a wish, one's own choice,
  and the organizer's suggestions. The game's page and the participant's page gain ways into them.
- **Database:** each person's text, their wishes, their choice and the organizer's
  suggestions, all deleted with the person and the game. A link remembers whether it replaced
  another.
- **Docs:** `docs/product/capabilities.md` (who sets exclusions, U6), `docs/product/ux.md`
  (no tab bar yet, U6, the flows), `docs/technical-design.md` (the tables as built, and what a
  link's device may write).
