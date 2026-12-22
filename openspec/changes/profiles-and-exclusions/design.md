## Context

See proposal.md for why. C1 to C3 left the patterns this change follows:
- the organizer reads and writes as the role `app` under row-level security, inside
  `changing`, which locks the game's row;
- a link's device isn't an account: it gets only what security-definer functions answer to a
  person's id and the hash of the device's cookie;
- `useFormAction` keeps what was typed when the app fails or the connection drops, and
  `orFailed` logs only a step, an error's code and its message.

`docs/technical-design.md` left open how to store wishes, and says exclusions are "pairs of
members, stored once". This change settles the first and differs in the second: what each person
chose and what the organizer suggested are stored apart, since they are seen by different people.

Nothing is deployed.

## Goals / Non-Goals

**Goals:**
- The server's own role can't read who chose whom, so no page can show it by mistake.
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
| `choices` | `game_id`, `member_id` and `other_id` (key), `marked`, `link_id`: what a person saved about another, and with which link | nothing |
| `suggestions` | `id`, `game_id`, `one_id`, `other_id`, `position`: pairs the organizer suggested | select, insert, delete, for its own games |

`links` gains `renewed`: whether it replaced another. `replaceLink` sets it.

- Checks repeat the limits: 1,000 characters for a text, 80 and 300 for a wish. No text means
  no row. The 20 wishes are counted in the function that saves one.
- `choices` and `suggestions` point at people through `(game_id, id)`, a new unique key on
  `members`, so a pair can never cross games.
- `suggestions` is unique on the pair in either order.
- **What counts for a person about another** is worked out, not copied: their row in `choices`, marked
  or not, if there is one; else whether the two are suggested now. Saving writes a row for everyone
  the page listed, unmarked ones included. So a suggestion counts until the person saves with it in
  view, and never touches what they decided. Two people are kept apart if it counts for either. C5
  reads it with this rule, whatever the link.
- **`link_id` is what hides a choice after a new link.** A row is shown only if it was saved with the link the person has now; otherwise the page shows
  the suggestion. A new link has another id, so nothing needs to be cleared. The
  organizer has no link, so theirs is null. There is no foreign key, since the old link is deleted.
- **Wishes are rows,** not JSON: changing one can't lose another that was saved from a second
  tab.
- **A wish's id is made when its form is opened** and is part of the key with the person's.
  Saving is "insert, or update if it is there". So a repeated request adds nothing, saving a
  deleted wish brings it back, and one person can't touch another's by naming its id. Saving
  clears the browser's copy of the form, so going back to it gives a new id.

*Alternative:* copy each suggestion into both people's marks when it is made. Then the app couldn't
tell a suggestion from a choice, and taking one back could undo what a person decided.

*Alternative:* only the marked people, and that a choice was saved. A suggestion the page didn't show,
about someone added since or an organizer who had stopped playing, would then be dropped unseen.

*Alternative:* delete the choice when a new link is made. Someone who changes phones and doesn't
choose again could be drawn with the person they wanted to avoid.

*Alternative:* the text as a column of `members`. The organizer may update people's rows, so the
database would let them write anyone's text.

### The functions

Security-definer functions are the only way to profiles, wishes and choices. Each takes
the person's id and one proof: the device's hash, or the account.

| Function | Answers |
|---|---|
| `read_profile(person, member, device, account)` | The person's name, text and wishes, or null |
| `save_about(member, device, account, about)` | Whether it was saved. An empty text deletes it |
| `save_wish(member, device, account, id, title, detail)` | `saved`, `full`, or null |
| `delete_wish(member, device, account, id)` | Whether the person may; a wish that isn't there is fine |
| `read_choice(member, device, account)` | Who is marked, who was suggested, and whether to mention an earlier link; or null |
| `save_choice(member, device, account, listed, marked)` | `saved`, `everyone`, or null |

- **Who may write:** the device that holds the person's link; or, for the organizer's own row,
  the account that organizes the game. And the person must play. One internal function decides
  this, and `app` can't call it.
- **Who may read a profile:** `member` is who reads: the person whose link the device holds, or the
  organizer, playing or not, of a game the account organizes. The person read must play in that same game,
  so another of the organizer's games never opens inside this one.
- **The proof follows the address.** Pages under `/play/…` pass only the device, and pages under
  `/games/…` only the account. A browser that holds both is never allowed more by one than its
  page asks for.
- **Locking:** each write locks the game's row, as `changing` does, and then checks again who
  may write. So a write waits for a removal or a new link, and sees it.
- **`read_choice`** never says whether something was saved before. With a new link it answers the
  same whether or not there is an earlier choice. It mentions one only from what it may show: the
  link replaced another, and someone listed has no row of this link.
- **`save_choice`** works in this order. First it checks that someone who plays would be left
  unmarked: for people in `listed`, the ids the page showed, by `marked`; for the rest, by what the
  page would show now. Rows of another link are ignored here, so the answer can't tell what they
  hold. If nobody would, it changes nothing, and answers `everyone`. That
  includes when nobody else plays: the refreshed page then has no list, and so no error to show. Only then it writes a row
  for each person listed who is still in the game, playing or not, over any row of another link. It
  deletes nothing, so a hidden row about an organizer who wasn't playing stays. Ids that aren't in
  the game are ignored without a word.
- `participant_game` also returns whether the asking person has written something, for the line on
  their own page. It says nothing about anyone else's.

Tried on local Postgres on 2026-12-22, in transactions that were rolled back: another device, the
organizer and no proof at all neither read nor change what is Juan's; a suggestion shows for its two
people and nobody else, and removing it for one leaves it for the other; after a new link the old
device gets nothing, the new one sees no choice while the old one is still stored, and saving again
replaces it; a refused save from a new link answers the same whatever the hidden choice holds,
and leaves it stored; a suggestion the page didn't list keeps counting; `app` is refused `choices`,
`wishes` and the internal functions; a pair
across games is refused by the key; another account sees and adds no pair; and removing a person
leaves none of their pairs.

### Suggesting

Plain queries inside `changing`, under the policy. Adding answers `added`, `already` or `gone`, which
also covers an organizer who no longer plays. Taking back deletes by the suggestion's id, and finding
nothing is fine. The page lists only suggestions in which both play. Two names are joined by a
function in `src/domain/names.ts`, since JavaScript's own `Intl.ListFormat` writes "y Íñigo".

### Pages and actions

| Page | What |
|---|---|
| `/play/[member]/profile`, `/games/[id]/profile` | "Tu perfil" |
| `…/profile/about` | The text's form |
| `…/profile/wishes/new`, `…/profile/wishes/[wish]` | A wish's form |
| `/play/[member]/people/[person]`, `/games/[id]/people/[person]` | Someone's profile |
| `/play/[member]/choice`, `/games/[id]/choice` | "Con quién no querés que te toque" |
| `/games/[id]/suggestions` | "A quiénes separar" |

- The screens, forms and actions for a profile and a choice are written once and take a small value that says who
  is writing: a device's person, or a game's organizer. Each route file only builds that value.
- **A wish that isn't there** redirects to "Tu perfil".
- **No access, or no such person,** redirects to the list the page came from: `/play/[member]` or
  `/games/[id]`. That page already answers a lost device with "Este link no funciona", a signed-out
  one with the sign-in page, and a stranger with "No encontramos esta página". So there is one
  place that decides each answer.
- After saving, the action redirects with a fixed word in the address (`?saved=about`, `wish`,
  `deleted`, `choice`), as `?joined` does. The page knows the words, so an address can't make it
  say anything else. "A quiénes separar" stays on its page and shows its answer there.
- `/play/…` and `/games/…` already get `no-store`, and `/play/…` `noindex`, at any depth
  (`next.config.ts`), and the proxy renews the device's cookie there.
- The forms work before the scripts load, as C3's do.
- Deleting a wish doesn't ask first. It is one short line that its owner can write again.

### Text people write

- `src/domain/profile.ts` cleans and checks a text and a wish, without Next.js or the database, by
  the numbered rules in the spec. It turns the `\r\n` that forms send into one line break first, and
  keeps the characters inside an emoji with JavaScript's `\p{RGI_Emoji}`, built with
  `new RegExp(…, "v")` because the project's TypeScript target refuses that flag in a literal. This runs only on the server.
- React escapes everything. `src/domain/web-addresses.ts` splits a text into plain parts and
  addresses, by the spec's rule, with JavaScript's own `URL` deciding what is valid. Only `http`
  and `https` can come out, whatever is typed. Links get `target="_blank"` and
  `rel="noopener noreferrer"`.
- Line breaks are kept with CSS (`white-space: pre-wrap`), and long words break.
- Texts of up to 1 MB reach the action, which is Next.js's own limit. A longer one is stopped in
  the browser, as in C2's list, with the length message.

### Text and components

New strings go in `messages/es-AR.json` under `profile`, `choice` and `suggestions`. The new
components are those in prototype.md. No new dependencies.

### Tests

- **End to end:** one test per scenario a person can see, in new files beside C3's.
- **"Looks and is sent the same":** the raw answers for each page are compared before and after
  someone saves a choice or the organizer suggests a pair, with values that change on every load taken
  out. The test first shows that those who should see it do.
- **Database tests:** grants on the four tables, each function for each kind of device and
  account, the limits, pairs across games, and removal. A save and a removal at the same moment
  run as two connections, many times.
- **Unit tests:** cleaning, the limits, web addresses, and joining two names.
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
- as Ana, suggest separating Juan and Vale; as each of them, see it marked; as Juan, remove it, mark
  Pedro and save; look at every page as Vale, Pedro and Ana for any sign of it;
- as Ana, take the suggestion back: Juan's choice stays, and Vale has nobody marked;
- make a new link for Juan and open it in a private window: it shows no choice, a refused save says
  nothing of it, the database still holds it, and saving there replaces it;
- as Ana, stop playing and play again: her profile comes back;
- remove Vale, and see that the database keeps nothing about her;
- each form once with `npm run dev` too, since C3 had a fault only there.

The main screens are compared with the prototype at phone and desktop sizes. The manual VoiceOver
pass waits until after the MVP (T12 in docs/technical-design.md).

## Risks / Trade-offs

- **Exclusions do nothing until the draw exists:** → C5 is next, and nothing is deployed before it.
- **Choices and suggestions together can make a draw impossible:** → the page can't warn of it
  without giving a choice away. When the suggestions alone cause it, it could, but people are often
  still being added then. C5 says who can't be matched, not why (S2).
- **Two people both have to remove a suggestion** for it to stop: → the page says that the other person
  chooses too. It never says what they chose.
- **A suggestion can be awkward,** such as two people who fell out: → the organizer is told that both see
  it, before suggesting. They can ask each one to choose in private instead.
- **After a new link, a person may not remember what they chose:** → the page says that it still counts,
  and saving again replaces it.
- **The organizer guesses that someone chose a person,** when a draw is impossible: → C5 decides
  its words with that in mind.
- **Someone writes something hurtful or private in a profile:** → the page says who reads it, and the
  organizer can remove a person. Reporting it to an admin comes with the admin's tools.
- **Two tabs changing the same text:** → the last one wins. It is one person's own text.

## Migration Plan

Local only: `supabase db reset` applies the migration in tests and CI. Rolling back is reverting the
change, since no deployed data exists.

## Open Questions

None.
