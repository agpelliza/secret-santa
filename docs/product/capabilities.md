# Capability map

Status: **agreed** by the maintainer on 2026-12-13: the capabilities, the split
into changes and their order. The [open items](#open-items) are still open. These are the functional specs for the whole of v1 at
requirement level: the roles, what each one may do, the capabilities, their
requirements and the scenarios that matter most. Builds on the
[brief](brief.md) (decisions D1–D20) and the [UX overview](ux.md) (questions
S1–S11).

The harness puts specs on `main` only through an approved change. So this map is
the plan: when a change starts, its slice becomes OpenSpec specs, with every
scenario written out and given an id, plus a prototype at spec level. Where a
change's specs and this map differ, the change wins, and this map is updated in
the same pull request.

## Glossary

| Term | Meaning |
|---|---|
| Game | One Secret Santa exchange: its people, settings, draw and messages. |
| Organizer | The account that created the game. Exactly one per game. |
| Co-organizer | An account the organizer adds to help run one game. |
| Admin | Someone who runs the platform. Not a role inside any game. |
| Participant | A person who takes part in a game's draw. The organizer is one unless they opt out. |
| Guardian (*responsable*) | A participant who also plays for one or more dependents. |
| Dependent (*a cargo*) | A participant who can't play alone. Has a name only; their guardian acts for them. |
| Account | Sign-in with an email and a one-time code. Has a profile that carries over between games. |
| Personal link | A private link to one participant's part of one game. Works on the one device where the participant first confirms who they are. |
| Joined | A participant has opened their personal link on a device, or accepted the game with an account. Dependents count as joined. Joining is all that is required. |
| Profile | Free text a participant writes about themselves. Optional. |
| Wish | A specific gift idea a participant adds. Optional. |
| Exclusion | A pair of participants who must not be drawn for each other, in either direction. It holds while it counts for either of them. |
| Suggestion | A pair the organizer suggests to separate. It counts for each of the two until they choose for themselves. |
| Draw | Assigning each participant one other participant to give to, respecting exclusions. |
| Giver / recipient | In a pair, the person who gives and the person who receives. |
| Clue | An anonymous message from a giver to their recipient. |
| Dropout | A participant who leaves after the draw. |
| Delivery date | When gifts are exchanged. Can be moved later. |
| Retention period | How long after the delivery date the game and all its data are kept. |

## Roles and permissions

Inside a game. "Self" means the participant, or their guardian acting for them.

| Action | Organizer | Co-organizer | Participant (link or account) | Admin |
|---|---|---|---|---|
| See who is in the game | Yes | Yes | Yes | No |
| See joined and link status of others | Yes | Yes | No | No |
| Add, remove or invite people (before the draw) | Yes | Yes | No | No |
| Send someone a new personal link | Yes | Yes | No | No |
| Change name, dates, budget, retention | Yes | Yes | No | No |
| Add or remove co-organizers | Yes | No | No | No |
| Run the draw | Yes | Yes | No | No |
| Handle a dropout | Yes | Yes | No | No |
| Delete the game | Yes | No | No | Yes |
| Write own profile, wishes, exclusions | Self | Self | Self | No |
| Suggest who to separate | Yes | Yes | No | No |
| See what someone chose about exclusions | Self | Self | Self | No |
| Read everyone's profile and wishes | Yes | Yes | Yes | No |
| See own recipient | Self | Self | Self | No |
| See anyone else's recipient | Never | Never | Never (a guardian sees their dependents') | Only to solve a problem, recorded |
| Send clues to own recipient | Self | Self | Self | No |

Platform level: what admins can do beyond deleting a game is decided in a later
change (C14). Admins can see everything in a game, pairs and clues included,
but only to solve a problem, and each look is recorded (D2).

## Capabilities

Each section names the capability (its folder under `openspec/specs/`), its
requirements, and the scenarios that matter most. "Phase" refers to the game
phases in [ux.md](ux.md#game-phases).

### `accounts`

Signing in with an email, and what an account keeps.

- **Sign in with an email code.** The app emails a 6-digit code; entering it
  signs the person in. Scenarios: correct code; wrong code; expired code; too
  many attempts; asking for another code; email typed wrong.
- **Remember the device.** A signed-in device stays signed in until the person
  signs out, with no new code needed. Scenarios: reopening the app; reopening
  months later; installing the app; signing out.
- **My games.** An account sees its active and past games and its role in each.
  Scenarios: no games; a game in each phase; a deleted game is gone.
- **Account profile.** The account's profile is the starting point in each new
  game, and editing it in one game doesn't change others (D20). Scenarios: first
  game; a second game starts with the profile; editing in one game.
- **Delete my account.** Removes the account and its data. Scenarios: with no
  games; while in an open game; while organizing a game (*open: blocked, or
  hand over first?*).

### `personal-links`

The private link each participant gets, and keeping it to one device.

- **Each participant has a personal link.** It opens that participant's part of
  one game without signing in. Opening it changes nothing until the person
  confirms who they are, so link previews and email scanners don't count.
  Scenarios: confirm the name; "this isn't me"; a preview opens the link.
- **A link works on one device** (D10): the first where the person confirms.
  Scenarios: reopen on the same device; install the app after confirming; open
  on a second device, which is told the link was already used and whom to ask;
  confirming inside a messaging app's built-in browser, which
  is asked to open the link in the real browser first.
- **A new link replaces the old one.** The old link and the device that used it stop
  working. It is the only kind of new link (2026-12-22), so there is one device per person
  at a time. The person asks the organizer for it by message, not in the app (S7).
  Scenarios: old link says so; the other device is signed out; the new link works.
- **Organizers see each link's state:** not sent, sent, used. Scenarios: one per state.
- **Move to an account** (D13, S11). Someone using a link makes an account with
  the email the game has for them, and keeps the game. Their game profile becomes
  the account profile if the account has none. Scenarios: email matches; email
  doesn't match; no email in the game (S6, *open*).

### `games`

Creating and running one game, and its phases.

- **Create a game.** Name, delivery date (today or later), optional budget range
  (D19), and whether the organizer takes part. The invitation language (D16) comes with
  the emails (C15).
  Scenarios: valid; missing name; past date; "from" above "to"; organizer not
  playing.
- **The game moves through phases** setup, open, drawn, delivered, and is deleted
  when its retention period ends. No phase is stored: where a game stands follows from its
  links, its draw and its delivery date. Scenarios: each transition and what starts it.
- **Change the game's settings.** Name, budget, retention period (C6). A period that would delete the
  game at once is refused. Scenarios: change each one; participants see the change.
- **Move the delivery date.** Everyone is told. Moving it later reopens a
  delivered game. Scenarios: before the draw; after; after delivery.
- **Co-organizers** (D9). The organizer adds or removes them from people who have
  an account. Scenarios: add; remove; a co-organizer can't delete the game or
  manage co-organizers.
- **Delete a game** (C6). Only the organizer (later an admin too), with confirmation. Removes
  everything at once, with no way back (2026-12-23). Nobody is told: old links show the usual page of a link that
  doesn't work. Scenarios: before the draw; after; participants then see their link doesn't work.
- **Home shows the next step** for each person in each phase. Scenarios: one per
  role and phase, as in the prototype.

### `participants`

Who is in a game.

- **Add people.** A name, with no repeated names in a game. Scenarios: one person;
  repeated name left out. An optional email comes with C15.
- **Add several people at once** by pasting a list split by commas, semicolons,
  " y " or lines. Emails are left out until C15. The app shows
  who it understood first. Scenarios: as tested in the prototype.
- **Invite people.** The organizer sends each person their link with the phone's share
  menu, or copies it. With C15, people with an email get it by email. Scenarios: share;
  copy; resend; email.
- **Remind people who haven't joined.** Scenarios: some with email, some without.
- **Dependents and guardians** (D3). A dependent has a name and a guardian, needs
  no invitation, and is never drawn with their guardian. The guardian switches
  between playing as themselves and as each dependent. Scenarios: add a
  dependent; guardian acts for them; guardian sees the dependent's recipient.
- **Remove someone before the draw.** Their profile, wishes and exclusions go with
  them. Scenarios: remove; can't remove a guardian who still has dependents (*or
  remove both?*).
- **Leave a game before the draw.** A participant removes themselves and their
  data. Scenarios: leave; the organizer can't leave (*open*).

### `profiles`

What participants tell each other, to help choose gifts.

- **Write a profile** (D18). Free text, optional, up to a set length. Scenarios:
  write; edit; clear; a guardian writes their dependent's.
- **Add wishes.** A title and an optional detail (U6). Optional. Scenarios: add;
  edit; delete.
- **Everyone in the game sees every profile and wish** (D4). Scenarios: a
  participant opens someone's profile; a recipient with nothing written suggests
  asking someone who knows them.
- **Nothing is required.** Not writing a profile or wishes never blocks joining or
  the draw, and is never shown as pending. Scenario: empty profile, game drawn.

### `exclusions`

Who must not be drawn for whom.

- **Suggest who to separate** (C4). The organizer suggests pairs from what they know
  of the group, so that players have less to do. Both people see it. Scenarios: suggest;
  take back; already suggested.
- **Choose exclusions** (C4). Before the draw, each participant has the last word: they
  keep or remove what was suggested and mark others, in either direction. Nobody sees
  what they chose, the organizer included, and a new link doesn't show it. Scenarios:
  mark; remove a suggestion; a new link; locked after the draw (C5, built).
- **Guardians and dependents are always excluded** from each other. Scenario:
  shown as fixed.
- **Ask for exclusions to be reviewed** when the draw is impossible (S2; C5). The
  organizer sends a ready message to whoever they choose; they never see who excluded
  whom. Scenarios: one person can't be matched; no single cause.

### `draw`

Pairing everyone, and showing each person only their own pair.

- **Run the draw.** Organizers run it once at least 3 participants are in. Not
  everyone has to have joined (S1). Every participant gives to exactly one other
  and receives from exactly one, and all exclusions hold. A draw is final until C11,
  and closes the list of people and the exclusions. Scenarios: valid draw;
  people who haven't joined; fewer than 3.
- **Refuse an impossible draw**, and say who could be left with nobody, never who
  excluded whom (S2). Names that depend on what players chose are given only the first
  time in a game; if the organizer's own part is enough to make it impossible, it says that instead.
  A failed try can still tell something about others' choices, which players are told where
  they choose. Scenarios: one person can't be matched; no combination; try again.
- **Draw with the organizer's own list**, once an ordinary draw couldn't be made: only
  "A quiénes separar" counts, and every player's page says so. Scenarios: decide alone; the list
  can't be done either; everyone is told.
- **Nobody sees a pair that isn't theirs** (D2). Organizers and co-organizers
  see that the draw ran, never who has whom; the same holds in any data an
  organizer can reach. No email names a recipient. Admins can look, only to solve
  a problem, and each look is recorded. Scenarios: an organizer looks at every
  screen; an organizer who plays sees only their own pair.
- **Reveal on purpose.** A recipient stays hidden until the person taps to reveal
  it, and can be hidden again. After a new link, the page also says with how many earlier
  links it was seen. Scenarios: reveal; hide; reopen the app; a lost phone.
- **Tell everyone the draw ran.** The organizer gets a ready message for the group (C5);
  later, those with an email get one (C15), and organizers message the rest (S3). Scenarios: with and without email.

### `dropouts`

Someone leaves after the draw (D5).

- **Replace a dropout.** The replacement takes over the dropout's giver and
  recipient. Only those affected are told. Scenarios: works; the replacement
  breaks an exclusion.
- **Ask who has already bought a gift.** Scenarios: ask; participants answer;
  organizers see counts and names.
- **Redraw everyone.** Scenarios: works; impossible.
- **Redraw part of the game.** Organizers choose people; the app always includes
  those affected without saying who they are (S4), and checks it works before
  changing anything. Scenarios: works; not enough people; nothing changes on
  failure.
- **Tell people whose recipient changed**, and ask organizers to nudge everyone
  without an email, affected or not (S3). Scenarios: with and without email.
- **Clues after a change** (S5). Received clues stay; a giver starts fresh with a
  new recipient.
- *Open: what if the dropout is the organizer, or a guardian (S9, S10)?*

### `clues`

Anonymous messages from a giver to their recipient (D11).

- **Send a clue** to your recipient, from the draw until the delivery date.
  Scenarios: send; empty refused; after the delivery date refused.
- **Read clues you received**, without knowing who sent them. Scenario: the
  recipient is told by email if they have one.
- **No replies** (S8).

### `notifications`

Email, its language, and limits.

- **Emails are sent for:** sign-in codes, invitations, new personal links, the
  draw, a changed recipient, a new clue, a moved delivery date, a reminder
  before the delivery date (*when?*), and asking who has bought a gift.
  Scenarios: one per email.
- **No email ever reveals a pair** to anyone but the giver (or their guardian).
- **Emails use the person's language,** or the game's language until they pick
  one (D16).
- **Limits.** Sign-in codes and invitations can only be requested so often, to
  stop abuse. Scenarios: under and over the limit.

### `localization`

Spanish (Argentina) first, English as the alternative (D6).

- **Each person chooses their language;** the default is Spanish (Argentina).
  Scenarios: default; switch; the choice is remembered.
- **Dates, money and plurals follow the language.** Scenario: a date and a budget
  in each language.

### `data-retention`

Keeping as little as possible, for as short as possible (D7, D12).

- **Delete a game when its retention period ends** (C6). The period counts from the
  delivery date: 1, 3 or 6 months, one year (the default) or two. A daily cleanup deletes the game, drawn or not.
  Nothing about it remains afterwards, not even that it existed. Scenarios: deletion
  runs; moving the delivery date moves the deletion; a missed day.
- **Show when data will be deleted,** on the game, in My games and on each participant's page (C6).
- **Delete unused accounts** (C6, 2026-12-23). An account with no games that nobody used for a year is deleted
  with its email. My account says so. Scenarios: a year without use; coming back later.
- **Collect only** names, optional emails, and what participants write.

### `install`

Using the app from the phone's home screen.

- **The app can be installed** from the browser, on iPhone and Android.
- **The app offers installation after something useful,** such as joining or a
  reveal, and remembers "not now".

Installing keeps people signed in on the same device, through links or
accounts; see [Identity](../technical-design.md#identity) in the technical
design.

## Changes, in order

Each change is one branch and one approval, and delivers something that works on
its own. The first five give a usable minimal game; the rest complete v1.
Building starts after the technical design and the scaffold.

The [story map](story-map.html) shows these changes, grouped into versions, and how far each
one is. Open it in a browser. Update a change's `status` in it when its pull request opens and
when it merges. Where the two differ, this document wins.

| # | Change | Capabilities | Delivers |
|---|---|---|---|
| C1 | `organizer-sign-in` | accounts (sign in, remember device, my games), localization (Spanish only) | An organizer can sign in. Specs: [accounts](../../openspec/specs/accounts/spec.md), [localization](../../openspec/specs/localization/spec.md) |
| C2 | `create-game` | games (create, its page, edit details), participants (add, paste, remove), accounts (My games lists games) | An organizer creates a game and adds people, by name only |
| C3 | `join-by-link` | personal-links (all but moving to an account), participants (send each person their link), games (who has joined) | The organizer sends each person their link, for example by WhatsApp, and people join from it, one device each |
| C4 | `profiles-and-exclusions` | profiles, exclusions | People say what they like and who to avoid |
| C5 | `draw-and-reveal` | draw | The draw runs and people see their recipient. The organizer tells everyone |
| C6 | `data-retention` | data-retention, games (how long to keep one, delete) | Data is deleted on schedule, or on request |
| C7 | `guardians` | participants (dependents and guardians) | Someone plays for a child |
| C8 | `clues` | clues | Givers send anonymous clues |
| C9 | `co-organizers-and-settings` | games (co-organizers, settings, delivery date) | Running a game together, and changing it |
| C10 | `participant-accounts` | accounts (profile across games, delete), personal-links (move to an account) | Regular players keep their games in one place, on every device they use |
| C11 | `dropouts` | dropouts | The game survives someone leaving |
| C12 | `english` | localization (English), notifications (language) | Everything in English too |
| C13 | `install-and-reminders` | install, notifications (reminder, limits) | Installing the app, and the last emails |
| C14 | `admin-basics` | admin (to be specified) | The maintainer can look after the platform |
| C15 | `game-emails` | participants (emails, invite by email, remind), notifications (invitations, draw email, the outbox) | People with an email get their invitation and the draw's news by email |

The MVP is C1 to C5 (maintainer, 2026-12-22). It asks for no participant's email and
sends no email but sign-in codes, so C15 comes after it, and before the changes that need
participants' emails (C10 and the emails in C8, C9, C11 and C13).

C6 comes early on purpose: the app holds personal data, so it shouldn't run for
real without deletion in place.

## Before the first change

- The technical design (architecture, hosting, data, email, how personal links
  survive installing the app, running unattended) goes in its own document and
  chore, so each change's design can point to it.
- Then the scaffold chore, with the tests section in `harness.yaml`.

## Decided items

| # | Question | Decided in | Decision |
|---|---|---|---|
| U2 | Organizer who doesn't play | C2 | Allowed, chosen when creating the game (2026-12-22). Same screens, without a recipient |
| U5 | Archived as its own phase? | C6 | No (2026-12-23): delivered is enough, and deletion follows the retention period |
| U1 | Product name | C1 | **Amigo invisible**, the working name (2026-12-14). It lives in the messages file, the code email's template and the email sender name, so a later name is a text change in those three places |

## Open items

Decide before or while writing the change that needs them.

| # | Question | Needed by | Recommendation |
|---|---|---|---|
| U6 | What a wish holds | C4 | Decided (2026-12-22): a title and one optional detail line |
| S6 | Link with no email moving to an account | C10 | Allow any email the person proves they own |
| S9 | A guardian drops out | C11 | Their dependents go with them, or get a new guardian first |
| S10 | The organizer drops out | C11 | They hand the game to a co-organizer first |
| P1 | Delete an account that organizes a game | C10 | Hand over or delete the game first |
| P2 | Remove a guardian before the draw | C7 | Remove their dependents with them, after a warning |
| P3 | Can the organizer leave before the draw? | C7 | No; they delete the game or hand it over |
| P4 | When the delivery reminder goes out | C13 | Three days before |
