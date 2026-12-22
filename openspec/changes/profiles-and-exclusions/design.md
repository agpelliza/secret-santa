## Context

See proposal.md for why. C1 to C3 left the patterns this change follows:
- the organizer reads and writes as the role `app` under row-level security, inside
  `changing`, which locks the game's row;
- a link's device isn't an account: it gets only what security-definer functions answer to a
  person's id and the hash of the device's cookie;
- `useFormAction` keeps what was typed when the app fails or the connection drops, and
  `orFailed` logs only a step, an error's code and its message.

`docs/technical-design.md` left open how to store wishes, and says exclusions are "pairs of
members, stored once". This change settles the first and differs in the second: what a person
marks and what the organizer separates are stored apart, since each may see only their own.

Nothing is deployed.

## Goals / Non-Goals

**Goals:**
- The server's own role can't read who marked whom, so no page can show it by mistake.
- One implementation of the profile for organizers and participants.
- Exclusions that the draw (C5) can read as they are.

**Non-Goals:**
- Using the exclusions, or saying that they make a draw impossible (C5).
- Locking anything after the draw: there is no draw yet. C5 adds it.
- Profiles that follow an account (C10) and profiles for a dependent (C7).

## Decisions

### The tables

One migration adds four tables, all deleted with the person and the game:

| Table | Columns | `app` may |
|---|---|---|
| `profiles` | `member_id` (key), `about` | nothing |
| `wishes` | `member_id` and `id` (key), `title`, `detail`, `position` | nothing |
| `exclusions` | `game_id`, `member_id`, `other_id`: whom a person marked | nothing |
| `separations` | `id`, `game_id`, `one_id`, `other_id`, `position`: pairs the organizer separated | select, insert, delete, for its own games |

- Checks repeat the limits: 1,000 characters for a text, 80 and 300 for a wish. No text means
  no row. The 20 wishes are counted in the function that saves one.
- `exclusions` and `separations` point at people through `(game_id, id)`, a new unique key on
  `members`, so a pair can never cross games.
- `separations` is unique on the pair in either order.
- **Wishes are rows,** not JSON: changing one can't lose another that was saved from a second
  tab.
- **A wish's id is made when its form is opened** and is part of the key with the person's.
  Saving is "insert, or update if it is there". So a repeated request adds nothing, saving a
  deleted wish brings it back, and one person can't touch another's by naming its id. Saving
  clears the browser's copy of the form, so going back to it gives a new id.

*Alternative:* one table for both kinds of exclusion, with who made it. The policy that lets the
organizer read their own would be all that hides the rest. Two tables need no such care.

*Alternative:* the text as a column of `members`. The organizer may update people's rows, so the
database would let them write anyone's text.

### The functions

Security-definer functions are the only way to profiles, wishes and people's marks. Each takes
the person's id and one proof: the device's hash, or the account.

| Function | Answers |
|---|---|
| `read_profile(person, member, device, account)` | The person's name, text and wishes, or null |
| `save_about(member, device, account, about)` | Whether it was saved. An empty text deletes it |
| `save_wish(member, device, account, id, title, detail)` | `saved`, `full`, or null |
| `delete_wish(member, device, account, id)` | Whether the person may; a wish that isn't there is fine |
| `read_exclusions(member, device)` | The ids the person marked who still play, or null |
| `save_exclusions(member, device, listed, marked)` | `saved`, `everyone`, or null |

- **Who may write:** the device that holds the person's link; or, for the organizer's own row,
  the account that organizes the game. And the person must play. One internal function decides
  this, and `app` can't call it.
- **Who may read a profile:** the same device for anyone in its game, or the account for anyone
  in a game it organizes. The person read must play.
- **The proof follows the address.** Pages under `/play/…` pass only the device, and pages under
  `/games/…` only the account. A browser that holds both is never allowed more by one than its
  page asks for.
- **Locking:** each write locks the game's row, as `changing` does, and then checks again who
  may write. So a write waits for a removal or a new link, and sees it.
- **`save_exclusions`** changes only people in `listed`, the ids the page showed. An added
  person stays unmarked, and an organizer who stopped playing keeps their mark. Ids that aren't
  in the game are ignored without a word. If everyone who plays now would be marked, it changes
  nothing.
- `participant_game` also returns whether the asking person has written something, for the line on
  their own page. It says nothing about anyone else's.

Tried on local Postgres on 2026-12-22, in a transaction that was rolled back: another device, the
organizer and no proof at all save nothing on Juan's row; `app` is refused `exclusions`, `wishes`
and the internal function; a pair across games is refused by the key; another account sees and
adds no pair; and removing a person leaves none of their pairs.

### Separating people

Plain queries inside `changing`, under the policy. Adding answers `added`, `already` or `gone`.
Undoing deletes by the pair's id and answers the names, or nothing if it wasn't there. The page
lists only pairs in which both play.

### Pages and actions

| Page | What |
|---|---|
| `/play/[member]/profile`, `/games/[id]/profile` | "Tu perfil" |
| `…/profile/about` | The text's form |
| `…/profile/wishes/new`, `…/profile/wishes/[wish]` | A wish's form |
| `/play/[member]/people/[person]`, `/games/[id]/people/[person]` | Someone's profile |
| `/play/[member]/exclusions` | "Con quién no querés que te toque" |
| `/games/[id]/separate` | "Separar personas" |

- The profile's screens, forms and actions are written once and take a small value that says who
  is writing: a device's person, or a game's organizer. Each route file only builds that value.
- **No access, or nothing to show,** redirects to the list the page came from: `/play/[member]` or
  `/games/[id]`. That page already answers a lost device with "Este link no funciona", a signed-out
  one with the sign-in page, and a stranger with "No encontramos esta página". So there is one
  place that decides each answer.
- After saving, the action redirects with a fixed word in the address (`?saved=about`, `wish`,
  `deleted`, `choice`), as `?joined` does. The page knows the words, so an address can't make it
  say anything else. "Separar personas" stays on its page and shows its answer there.
- `/play/…` and `/games/…` already get `no-store`, and `/play/…` `noindex`, at any depth
  (`next.config.ts`), and the proxy renews the device's cookie there.
- The forms work before the scripts load, as C3's do.
- Deleting a wish doesn't ask first. It is one short line that its owner can write again.

### Text people write

- `src/domain/profile.ts` cleans and checks a text and a wish, without Next.js or the database, by
  the numbered rules in the spec. It turns the `\r\n` that forms send into one line break first.
- React escapes everything. `src/domain/web-addresses.ts` splits a text into plain parts and
  addresses, by the spec's rule, with the browser's own `URL` deciding what is valid. Only `http`
  and `https` can come out, whatever is typed. Links get `target="_blank"` and
  `rel="noopener noreferrer"`.
- Line breaks are kept with CSS (`white-space: pre-wrap`), and long words break.
- Texts of up to 1 MB reach the action, which is Next.js's own limit. A longer one is stopped in
  the browser, as in C2's list, with the length message.

### Text and components

New strings go in `messages/es-AR.json` under `profile`, `exclusions` and `separate`. The new
components are those in prototype.md. No new dependencies.

### Tests

- **End to end:** one test per scenario a person can see, in new files beside C3's.
- **"Looks and is sent the same":** the raw answers for each page are compared before and after
  someone marks or separates people, with values that change on every load taken out. The test
  first shows that the person who chose does see it.
- **Database tests:** grants on the four tables, each function for each kind of device and
  account, the limits, pairs across games, and removal. A save and a removal at the same moment
  run as two connections, many times.
- **Unit tests:** cleaning, the limits, and web addresses.
- **Failures:** the function's execute grant is taken from `app` and given back, as C3's tests do.
- **Red proof:** main has none of these pages. Tests that something isn't shown first show it
  where it should be, so they can't pass on main. The scenarios of the games, participants and
  personal-links specs that this change doesn't touch keep their tests.
- **Access checks and limits:** each is broken on purpose once, to see its test fail.

### Reviews

At most two rounds of code review, with the security reviewer in both, as agreed for C2.

## Verification

Run the built app against local Supabase and check by hand, at phone size:
- as Juan, in his own browser, write a text and two wishes, one with a web address; change one and
  delete the other; read them as Vale and as Ana;
- as Juan, mark Vale; look at every page as Vale and as Ana for any sign of it;
- as Ana, separate Juan and Vale, and undo it; Juan's mark is still there;
- as Ana, stop playing and play again: her profile comes back;
- remove Vale, and see that the database keeps nothing about her;
- each form once with `npm run dev` too, since C3 had a fault only there.

The main screens are compared with the prototype at phone and desktop sizes. The manual VoiceOver
pass waits until after the MVP (T12 in docs/technical-design.md).

## Risks / Trade-offs

- **Exclusions do nothing until the draw exists:** → C5 is next, and nothing is deployed before it.
- **Marks and separations together can make a draw impossible:** → each page can't know about the
  other without giving it away. C5 says who can't be matched, not why (S2).
- **The organizer guesses that someone marked a person,** when a draw is impossible: → C5 decides
  its words with that in mind.
- **Someone writes something hurtful or private in a profile:** → the page says who reads it, and the
  organizer can remove a person. Reporting it to an admin comes with the admin's tools.
- **Two tabs changing the same text:** → the last one wins. It is one person's own text.

## Migration Plan

Local only: `supabase db reset` applies the migration in tests and CI. Rolling back is reverting the
change, since no deployed data exists.

## Open Questions

None.
