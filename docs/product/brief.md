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

An organizer sets up a game and invites people. Participants join and, if they
like, write a short profile about themselves, add wishes, and say who they
shouldn't be drawn with. The app draws pairs that respect those exclusions. Each
person sees only their own recipient, and everyone can see everyone's profile
and wishes.

## Who uses it

| Role | Who | Can | Signs in with |
|---|---|---|---|
| Admin | The maintainer, and anyone they appoint | Platform-wide actions, such as seeing analytics and general information, removing games and approving exceptions. Defined later. | Account |
| Organizer | The person who sets up a game; usually also takes part | Set up the game, invite people, run the draw, handle dropouts, see their past games | Account |
| Co-organizer | Someone the organizer adds to help run one game | Everything the organizer can, except delete the game | Account |
| Participant | Friends, family, coworkers; any age; often on a phone, often not technical | Join, keep a profile, wishes and exclusions (all optional), see who they're buying for, see everyone's profile and wishes, send clues | Account or personal link |
| Guardian (*responsable*) | A participant who also plays for someone who can't play alone | Everything a participant can, for both people | Account or personal link |
| Dependent (*a cargo*) | Someone who can't play alone, such as a young child | Receive a gift; their guardian plays for them | Nothing: their guardian acts for them |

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
   suggested budget range. They can add co-organizers.
2. The organizer adds participants and dependents, one at a time or by pasting
   a list, and gives each dependent a guardian.
3. The organizer invites participants by email, or copies their personal links
   to share elsewhere.
4. Participants join. That is all they must do. They can also write a profile,
   add wishes and set exclusions. Guardians do the same for their dependents.
5. The organizer sees who has joined and who is ready, without seeing anyone's
   pair.
6. The organizer runs the draw, which respects the exclusions. If they make it
   impossible, the app says who could be left with nobody. The organizer can ask
   people to review what they chose, or draw with only their own list of who to
   separate; then every player's page says so.
7. Each participant is told their recipient. Guardians also see their
   dependent's recipient. Everyone can read every profile and wish in the game.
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
  theirs. The only exception is a guardian, who sees their dependent's pair. This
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
- Organizers, co-organizers, participants, guardians and dependents
- Profiles, wishes and exclusions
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
  Dependents need only a name. No other personal data.
- Pairs are visible only to the giver, and to the giver's guardian if they have
  one. Organizers and co-organizers can see that the draw ran, not who drew
  whom. Admins can see everything, to solve unusual cases, and each look is
  recorded (D2).
- A personal link is as good as a password for its game, so it works on one
  device only: the first one where the participant confirms who they are (D10).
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
- **Maintenance:** once v1 is ready, the app runs unattended. Dependencies stay
  updated without the maintainer having to remember to check, and they hear from
  the project only when something needs them. See
  [Running unattended](#running-unattended).

### Running unattended

To settle in the technical design, and to check again before v1 is called done.
These are starting points (*Proposed*), not decisions:

- **Updates:** a bot opens grouped dependency updates after a short wait. A
  scheduled agent handles what the bot can't: major versions, updates that break
  tests, and security alerts. Fewer dependencies means less to maintain.
- **Merging:** see D17.
- **Monitoring:** alert the maintainer when something fails, including when the
  automation itself stops. Cover the failures nobody would notice, such as the
  scheduled data deletion and email delivery.
- **Idle periods:** the app is used mostly in December. Check which free services
  pause or switch off when a project is inactive.
- **Yearly rehearsal:** run a whole game automatically each November, before the
  season.
- **Backups:** check what the free tier includes.
- **Abuse:** limit how many sign-in and invite emails can be requested.
- **Expiry:** track the domain, keys, tokens and end-of-support dates.
- **Shutdown:** define how to close the app and delete everyone's data.

## Success looks like

- A game of 10 goes from creation to completed draw in one evening.
- Nobody asks the organizer "who do I have?" or "what does X want?".
- The app never shows anyone a pair that isn't theirs. Some can be worked out in
  small games, or in games arranged for it (D2).
- The app works in its second December without the maintainer having had to
  remember it (*Proposed*).

## Decisions

| # | Decision | Decided |
|---|---|---|
| D1 | How people sign in | Admins, organizers and co-organizers sign in with an email account. Participants choose between an account (email code) and a personal link shared by email or another channel. Both offer the same features unless a limitation is technically necessary. |
| D2 | Can the organizer see the pairs? | Never. Nor can co-organizers. Admins can see everything, only to solve unusual cases, and each look is recorded (revised 2026-12-13). No page shows them, but some can be worked out: in a game of 3 from one's own, with many people kept apart, or in a game the organizer arranges for it. The app says so where people draw or choose (accepted 2026-12-23). |
| D3 | People who can't play alone, or have no email | People with no email use a personal link. People who can't play alone get a guardian, who plays for them, knows their recipient, and may use one email for both. A guardian and their dependent are never drawn for each other. |
| D4 | Who can see a wishlist | Everyone in the game, so people get to know each other whoever drew whom. The same goes for profiles (D18). |
| D5 | Dropouts after the draw | Replacements if there are any; otherwise a full or partial redraw, informed by who has already bought a gift. See [Dropouts after the draw](#dropouts-after-the-draw). |
| D6 | Languages | Spanish (Argentina) by default, English as the alternative, chosen by each person. |
| D7 | Game dates and data retention | Every game has a gift delivery date, which can be extended. A game and all its data are deleted after a retention period; the default is one year. |
| D9 | Admins and co-organizers | An admin manages the platform: analytics, general information, removing games, approving exceptions and other platform actions, defined later. A co-organizer helps run one game and can do everything the organizer can except delete it. |
| D10 | Stopping peeks through a personal link | A link works on one device: the first where the participant confirms who they are. Opening it without confirming, as link previews do, uses nothing up. Another device sees that the link was already used, and can ask the organizers for a link for that device, or the person can create an account, which works on any device. If someone else used the link first, the organizers' new link replaces it and signs that device out. The organizer sees whether each link has been used. (Refined 2026-12-13.) |
| D11 | What a clue is | An anonymous message from a giver to their recipient, which the recipient sees in the game. |
| D12 | Retention details | The period counts from the delivery date. The organizer can change it per game, between one month and two years. Nothing about the game remains in anyone's history after deletion. |
| D13 | Moving from a personal link to an account | Someone with a personal link can make an account with the email the game has for them, and keep the game. |
| D14 | Target date for a first usable version | None. Follow every step properly. |
| D15 | Names for the people in D3 | *Responsable* and *a cargo* in Spanish; "guardian" and "dependent" in English. The interface can say "Ana juega por Tomás" ("Ana plays for Tomás"). |
| D18 | Profiles and wishes | Each participant can write a free-text profile about themselves, which is likely the most used way to help a giver. Wishes are optional extras, more likely used by people with an account who play often. Neither is needed to take part: joining is enough. |
| D19 | Budget | The organizer can suggest a range (from and to), or leave either end open. |
| D20 | Profiles across games | Only for accounts: an account's profile is the starting point in each new game, and can be edited there. Someone using a personal link has a profile per game, and the app never matches people across games by name. |

## Open decisions

| # | Decision | Recommendation | Why it matters early |
|---|---|---|---|
| D8 | Sending email: buy a domain, or find a free way to send to anyone | Compare options and costs during technical design | Sign-in codes and invites need email to reach anyone, and a domain may be the project's only cost |
| D16 | Which language emails use before a person has chosen one | The game's language, set by the organizer | Invites go out before people pick a language |
| D17 | Can dependency updates merge without the maintainer? The [process](../process.md) says only the maintainer merges. | Yes for patch and minor updates, when the gate and tests pass; the maintainer merges the rest. This needs a change to the process. | Unattended merging is only as safe as the tests, so it sets how much the end-to-end tests must cover |
