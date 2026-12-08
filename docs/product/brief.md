# Product brief

Status: **draft**. Items marked *Proposed* are defaults awaiting the maintainer's
decision; see [Open decisions](#open-decisions). Decided items are listed under
[Decisions](#decisions).

## Problem

Running a Secret Santa by hand is fiddly. Someone draws names from a hat, or one
person does the draw and therefore knows every pair. Wishlists end up scattered
across chats, and couples or housemates get drawn for each other. Remote groups
can't draw from a hat at all.

## What the app does

An organizer sets up a game and invites people. Participants join, write a
wishlist, and say who they shouldn't be drawn with. The app draws pairs that
respect those exclusions. Each person sees only their own recipient and that
person's wishlist.

## Who uses it

| Role | Who | Wants to | Signs in with |
|---|---|---|---|
| Organizer | The person who sets up a game; usually also takes part | Get everyone in, set the rules, run the draw, chase stragglers, see past games | Account (email) |
| Admin | *To be defined: see D9* | | Account (email) |
| Participant | Friends, family, coworkers; any age; often on a phone, often not technical | Join quickly, say what they'd like, find out who they're buying for | Account or personal link |
| Sponsor | A participant who also plays for someone who can't play alone | Do everything a participant does, for both people | Account or personal link |
| Sponsoree | Someone who can't play alone (a young child, for example) | Receive a gift; their sponsor plays for them | Nothing: their sponsor acts for them |

The organizer is also a participant unless they choose not to be (*Proposed*).

### Two ways in for participants

- **Account.** The person signs in with their email and a one-time code. This is
  for people who play often or in several games at once. They see all their
  games in one place, see other participants' wishlists, and send clues.
- **Personal link.** Each participant has a private link to their part of one
  game. The organizer, or an admin, sends it by email or copies it to share on
  another channel, such as a messaging app. This suits people who only want to
  see who they have, and people with no email. The link needs no sign-in.

Organizers and admins always have an account, so their games are kept in their
history.

## Core journey (v1)

1. The organizer creates a game: a name, a gift delivery date and an optional
   budget.
2. The organizer adds participants and sponsorees, and gives each sponsoree a
   sponsor.
3. The organizer invites participants by email, or copies their personal links
   to share elsewhere.
4. Participants join, then add a wishlist and their exclusions. Sponsors do the
   same for their sponsorees.
5. The organizer sees who has joined and who is ready, without seeing anyone's
   pair.
6. The organizer runs the draw. The app refuses a draw the exclusions make
   impossible, and says why.
7. Each participant is told their recipient and can see that person's wishlist.
   Sponsors also see their sponsoree's recipient.
8. Until the delivery date, participants can send clues (see D11). The
   organizer can move the delivery date later.
9. The game's data is deleted a set time after the delivery date (see D12).

## Principles

- **The secret is safe.** Nobody, the organizer included, can see a pair that
  isn't theirs. The only exception is a sponsor, who sees their sponsoree's pair.
  This holds in the interface, the emails and the data.
- **Phone first.** It's designed for a phone and works on a desktop. It can be
  installed from the browser (a PWA), with no app store.
- **Low friction.** Joining by link takes one tap. Joining with an account takes
  under a minute and doesn't need a password.
- **Plain and warm.** It's festive in tone and clear in wording. It doesn't
  assume anyone's culture, religion or family structure.
- **Accessible.** Target WCAG 2.2 AA (*Proposed*).

## Scope

**In v1 (*Proposed*):**
- Accounts with email codes
- Personal links
- Games with a delivery date that can be extended
- Participants, sponsors and sponsorees
- Wishlists and exclusions
- The draw, and revealing each person's recipient
- Clues
- Email for invites and the draw
- Deleting games and their data on a schedule

**Later or never (*Proposed*):**
- Chat between a giver and their recipient
- Buying gifts or payments
- Gift links with affiliate tracking
- Repeating games that avoid last year's pairs
- Native apps

## Privacy and trust

- Collect the minimum: a display name, and an email address where one is used.
  Sponsorees need only a name. No other personal data.
- Pairs are visible only to the giver, and to the giver's sponsor if they have
  one. The organizer can see that the draw ran, not who drew whom.
- A personal link is as good as a password for its game. Because the organizer
  handles the links, they could peek at someone's pair (see D10).
- Each game and all its data are deleted a set time after its delivery date. The
  default is one year.
- No tracking, analytics cookies or ads (*Proposed*).

## Constraints

- **Cost:** free (`harness.yaml`, `cost.mode: free`). Any paid item, such as a
  domain to send email from, needs the maintainer's approval.
- **Data:** personal (`harness.yaml`). Changes that touch it get a security
  review.
- **Stack:** Next.js, Supabase, Resend and Vercel are allowed services. The
  technical design step confirms or revises the stack.

## Success looks like

- A game of 10 goes from creation to completed draw in one evening.
- Nobody asks the organizer "who do I have?" or "what does X want?".
- Nobody can find out a pair that isn't theirs.

## Decisions

| # | Decision | Decided |
|---|---|---|
| D1 | How people sign in | Organizers and admins sign in with an email account. Participants choose between an account (email code) and a personal link that the organizer or an admin shares by email or another channel. |
| D2 | Can the organizer see the pairs? | Never. |
| D3 | People who can't play alone, or have no email | People with no email use a personal link. People who can't play alone get a sponsor, who plays for them, knows their recipient, and may use one email for both. A sponsor and their sponsoree are never drawn for each other. |
| D7 | Game dates and data retention | Every game has a gift delivery date, which can be extended. A game and all its data are deleted after a retention period; the default is one year. |

## Open decisions

Each has a recommendation. When one is decided, move it to
[Decisions](#decisions) and remove *Proposed* from the text above.

| # | Decision | Recommendation | Why it matters early |
|---|---|---|---|
| D4 | Who can see a wishlist | Everyone in the game with an account can see every wishlist. People using a personal link see their recipient's wishlist and edit their own. | Shapes the participant screens and what a link grants |
| D5 | What happens if someone drops out after the draw | The organizer can redraw everything, and everyone is told | Without it, one dropout breaks the game |
| D6 | Languages for v1 | English and Spanish | Copy, dates and currency formats are built in from the start |
| D8 | Email sending domain: a paid domain, or the provider's shared one if it allows other recipients | Check during technical design | May be the only cost |
| D9 | What an admin is, and how it differs from an organizer | A co-organizer of one game: the organizer adds them, and they can do everything the organizer does except delete the game. Like the organizer, they never see pairs. | Sets the roles and permissions in the specs |
| D10 | Stopping the organizer from peeking through a personal link | A link works on the first device that opens it. If someone else opened it first, the participant sees that, and the organizer can issue a new link, which disables the old one. The organizer sees whether each link has been opened. | Without it, D2 holds in the app but not in practice |
| D11 | What a clue is | An anonymous message from a giver to their recipient, which the recipient sees in the game. Only people with an account send clues. | New feature: shapes the participant screens and notifications |
| D12 | Retention details | The period counts from the delivery date. The organizer can change it per game, between one month and two years. Nothing about the game remains in anyone's history after deletion. | Sets the data model and what history shows |
| D13 | Can someone with a personal link later make an account and keep that game? | Yes, if they sign in with the email the game has for them | Avoids people losing games when they switch |
| D14 | Target date for a first usable version | None; this season would need a very small v1 | Sets how small v1 must be |
