# Product brief

Status: **draft**. Items marked *Proposed* are defaults awaiting the maintainer's
decision; see [Open decisions](#open-decisions). Decided items are listed under
[Decisions](#decisions).

Feature lists in this brief are examples, not a complete list. The specs step
defines and polishes them.

## Problem

Running a Secret Santa by hand is fiddly. Someone draws names from a hat, or one
person does the draw and therefore knows every pair. Wishlists end up scattered
across chats, and couples or housemates get drawn for each other. Remote groups
can't draw from a hat at all.

## What the app does

An organizer sets up a game and invites people. Participants join, write a
wishlist, and say who they shouldn't be drawn with. The app draws pairs that
respect those exclusions. Each person sees only their own recipient, and
everyone can see everyone's wishlist.

## Who uses it

| Role | Who | Can | Signs in with |
|---|---|---|---|
| Admin | The maintainer, and anyone they appoint | Platform-wide actions, such as seeing analytics and general information, removing games and approving exceptions. Defined later. | Account |
| Organizer | The person who sets up a game; usually also takes part | Set up the game, invite people, run the draw, handle dropouts, see their past games | Account |
| Co-organizer | Someone the organizer adds to help run one game | Everything the organizer can, except delete the game | Account |
| Participant | Friends, family, coworkers; any age; often on a phone, often not technical | Join, keep a wishlist and exclusions, see who they're buying for, see every wishlist in the game, send clues | Account or personal link |
| Sponsor *(name open: D15)* | A participant who also plays for someone who can't play alone | Everything a participant can, for both people | Account or personal link |
| Sponsoree *(name open: D15)* | Someone who can't play alone, such as a young child | Receive a gift; their sponsor plays for them | Nothing: their sponsor acts for them |

The organizer is also a participant unless they choose not to be (*Proposed*).
Nobody in any role sees a pair that isn't theirs (see [Privacy](#privacy-and-trust)).

### Two ways in for participants

- **Account.** The person signs in with their email and a one-time code. They
  see all their games in one place. This suits people who play often or in
  several games at once.
- **Personal link.** Each participant has a private link to their part of one
  game. The organizer or a co-organizer sends it by email or copies it to share
  on another channel, such as a messaging app. The link needs no sign-in. This
  suits people who only want to see who they have, and people with no email.

Both ways in offer the same features. A personal link gets a limitation only
where one is technically necessary, never as a product rule.

Admins, organizers and co-organizers always have an account, so their games are
kept in their history.

## Core journey (v1)

1. The organizer creates a game: a name, a gift delivery date and an optional
   budget. They can add co-organizers.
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
7. Each participant is told their recipient. Sponsors also see their
   sponsoree's recipient. Everyone can read every wishlist in the game.
8. Until the delivery date, participants can send clues. The organizer can move
   the delivery date later, and handle dropouts (see
   [Dropouts after the draw](#dropouts-after-the-draw)).
9. The game and all its data are deleted a set time after the delivery date.

### Dropouts after the draw

A dropout after the draw affects at least two people: the dropout's giver, who
has lost their recipient, and the dropout's recipient, who has lost their giver.

1. The organizer marks who dropped out. The app asks whether there are
   replacements.
2. **With replacements:** each replacement takes a dropout's place. The app
   tells the people whose recipient changed, and the replacement. If a
   replacement breaks an exclusion, the app says so and the organizer goes to
   step 3.
3. **Without replacements:** the organizer can ask participants to report
   whether they have already bought their gift. With those answers, the
   organizer chooses to redraw everyone, or only a group of people that includes
   everyone affected by the dropout.
4. Before a partial redraw, the app checks that the chosen group can be redrawn
   under the exclusions. If it can't, the app says so and asks the organizer to
   add people.
5. Everyone whose recipient changed is told.

Often the smallest fix is for the dropout's giver to give to the dropout's
recipient. The specs should check whether the app offers that directly.

## Principles

- **The secret is safe.** Nobody, whatever their role, can see a pair that isn't
  theirs. The only exception is a sponsor, who sees their sponsoree's pair. This
  holds in the interface, the emails and the data.
- **Phone first.** It's designed for a phone and works on a desktop. It can be
  installed from the browser (a PWA), with no app store.
- **Low friction.** Joining by link takes one tap. Joining with an account takes
  under a minute and doesn't need a password.
- **Plain and warm.** It's festive in tone and clear in wording. It doesn't
  assume anyone's culture, religion or family structure.
- **Local first.** It's written in Spanish from Argentina, with English as the
  alternative. Each person picks their language.
- **Accessible.** Target WCAG 2.2 AA (*Proposed*).

## Scope

**In v1 (*Proposed*):**
- Accounts with email codes
- Personal links
- Games with a delivery date that can be extended
- Organizers, co-organizers, participants, sponsors and sponsorees
- Wishlists and exclusions
- The draw, and revealing each person's recipient
- Clues
- Handling dropouts after the draw
- Email for invites, the draw and changes to it
- Spanish (Argentina) and English
- Deleting games and their data on a schedule
- A minimal admin role; its features are defined later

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
  one. Organizers, co-organizers and admins can see that the draw ran, not who
  drew whom.
- A personal link is as good as a password for its game. It works on the first
  device that opens it (D10).
- Each game and all its data are deleted a set time after its delivery date. The
  default is one year.
- Admin analytics come from the app's own data, in aggregate. No third-party
  tracking, analytics cookies or ads (*Proposed*).

## Constraints

- **Cost:** free (`harness.yaml`, `cost.mode: free`). Any paid item, such as a
  domain to send email from (D8), needs the maintainer's approval.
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
| D1 | How people sign in | Admins, organizers and co-organizers sign in with an email account. Participants choose between an account (email code) and a personal link shared by email or another channel. Both offer the same features unless a limitation is technically necessary. |
| D2 | Can the organizer see the pairs? | Never. Nor can co-organizers or admins. |
| D3 | People who can't play alone, or have no email | People with no email use a personal link. People who can't play alone get a sponsor, who plays for them, knows their recipient, and may use one email for both. A sponsor and their sponsoree are never drawn for each other. |
| D4 | Who can see a wishlist | Everyone in the game, so people get to know each other whoever drew whom. |
| D5 | Dropouts after the draw | Replacements if there are any; otherwise a full or partial redraw, informed by who has already bought a gift. See [Dropouts after the draw](#dropouts-after-the-draw). |
| D6 | Languages | Spanish (Argentina) by default, English as the alternative, chosen by each person. |
| D7 | Game dates and data retention | Every game has a gift delivery date, which can be extended. A game and all its data are deleted after a retention period; the default is one year. |
| D9 | Admins and co-organizers | An admin manages the platform: analytics, general information, removing games, approving exceptions and other platform actions, defined later. A co-organizer helps run one game and can do everything the organizer can except delete it. |
| D10 | Stopping peeks through a personal link | A link works on the first device that opens it. If someone else opened it first, the participant sees that, and the organizer can issue a new link, which disables the old one. The organizer sees whether each link has been opened. |
| D11 | What a clue is | An anonymous message from a giver to their recipient, which the recipient sees in the game. |
| D12 | Retention details | The period counts from the delivery date. The organizer can change it per game, between one month and two years. Nothing about the game remains in anyone's history after deletion. |
| D13 | Moving from a personal link to an account | Someone with a personal link can make an account with the email the game has for them, and keep the game. |
| D14 | Target date for a first usable version | None. Follow every step properly. |

## Open decisions

| # | Decision | Recommendation | Why it matters early |
|---|---|---|---|
| D8 | Sending email: buy a domain, or find a free way to send to anyone | Compare options and costs during technical design | Sign-in codes and invites need email to reach anyone, and a domain may be the project's only cost |
| D15 | Names for "sponsor" and "sponsoree" | "Responsable" and "a cargo" (English: "guardian" and "dependent"), shown in the interface as "Ana juega por Tomás" ("Ana plays for Tomás") | These are new terms in the specs, the interface and both languages |
| D16 | Which language emails use before a person has chosen one | The game's language, set by the organizer | Invites go out before people pick a language |
