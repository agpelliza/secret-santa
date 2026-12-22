## Context

See proposal.md for why. C1 left the patterns this change follows:
- the server connects as the role `app`, and each request's transaction records the
  account that is asking (`withAccount`), which row-level security checks;
- server actions with `useActionState`, `SubmitButton` and `useSubmitOnce`;
- messages in `messages/es-AR.json`;
- Vitest against local Supabase, and Playwright.

Nothing is deployed. There are no games tables yet.

## Goals / Non-Goals

**Goals:**
- Tables that C3 to C5 can build on without moving data.
- One place for each rule about names, dates and budgets, used when creating and editing.

**Non-Goals:**
- A column for the game's phase, participants' emails, links or roles other than the
  organizer. The changes that use them add them.
- The tab bar.

## Decisions

### Tables

One migration, `20261222000000_games.sql`:

- **`app.games`:** `id` (random uuid), `organizer_id` (an account), `name`,
  `delivery_date` (`date`), `budget_min`, `budget_max` (whole pesos, either may be null),
  `created_at`.
- **`app.members`:** `id` (random uuid), `game_id` (deleted with its game), `name`,
  `organizer` (boolean), `plays` (boolean, false only for an organizer), and `position`,
  an identity column that keeps the order people were added in.
- **Checks in the database** repeat the rules: lengths from 1 to 60 and 1 to 40, budget
  ends from 1 to 99,999,999 and in order, one organizer per game (partial unique index),
  and no repeated names (unique index on `game_id, lower(name)`).
- `organizer_id` restricts deleting an account that has games. C10 decides what deleting
  such an account does (P1); until then nothing deletes accounts.

*Why the organizer is in both tables:* `organizer_id` says which account may open the
game, and is all the policies need. The member row is their place in the list and,
later, in the draw. C3 gives members their own way in.

### Direct SQL under row-level security, not functions

C1 hid its counters behind database functions because `app` must not read them. Here the
organizer may read and write all of their game, so `app` gets narrow grants and the
policies do the rest:

| Table | `app` may | Only when |
|---|---|---|
| `games` | select; insert; update name, date and budget | `organizer_id` is the account asking |
| `members` | select; insert; update name and plays; delete | the member's game is visible under the policy above; delete also needs `organizer` to be false |

There is no grant to change `organizer_id`, `game_id` or `organizer`, nor to delete a
game (C6).

*Alternative:* one function per action, as in C1. More SQL to maintain, and the policies
would still be needed for reading.

### Limits hold when requests arrive together

- **20 games per account:** creating takes a transaction-level advisory lock for the
  account, counts its games, then inserts the game and the organizer's row.
- **Everything that changes a game** first runs `select … for update` on the game's row.
  That serializes changes to one game, and finds no row when the game isn't the
  account's, which is the "doesn't exist" answer.
- **50 people:** after the lock, the app counts the people, inserts the new names with
  `on conflict do nothing`, in the order given, and counts again. Over 50, it rolls the
  transaction back and says how many more fit. The names that weren't inserted are the
  repeated ones.

The transaction is the default *read committed*, so each statement after a lock sees what
the previous holder committed.

### The rules, in one place

Plain TypeScript in `src/domain/`, with no Next.js and no database, so the browser's
preview and the server run the same code:

- **`names.ts`**
  - `tidyName`, in this order: removes the characters in Unicode's categories Cc and Cf
    that aren't white space (control characters, zero-width ones and those that change
    text direction); puts accents in one form (NFC, since a list pasted from an iPhone or
    a Mac can write "é" as two characters); turns every run of white space into one
    space; trims. Lengths count characters as Postgres's `char_length` does. Emoji made
    of several joined ones come apart, which is accepted.
  - `readNames`: the participants spec's numbered rules, in that order. It cleans the whole
    text first, so an invisible character can't hide a separator. Emails need no
    pattern: once brackets are spaces, a word with text on both sides of an "@" is
    dropped. That can't get slow on a long text.
  - `newNames`: leaves out the repeated ones, comparing in lower case.
- **`game-form.ts`:** reads the form into either values or one error per field: names,
  the date's range, the budget's two ends.
- **`dates.ts`:** today in `America/Argentina/Buenos_Aires`, and one year later (from 29
  February, 28 February). Dates stay `YYYY-MM-DD` text everywhere: SQL reads them with
  `to_char`, since the driver turns a `date` into a moment in the server's time zone.
  They are shown with `Intl` in UTC, so every device sees the same day.

The order of the checks when adding people: the list too long, no names, a name too long, only repeated
names, a full game, over the limit.

The server never trusts the preview. The database's unique index has the last word on
repeated names; if the server's lower case and Postgres's ever disagree on a letter, the
name is counted as repeated.

### Pages and actions

| Page | What |
|---|---|
| `/games` | The list, ordered by the spec with today's date in Buenos Aires |
| `/games/new` | The form |
| `/games/[id]` | The game's page |
| `/games/[id]/edit` | The same form, filled in |
| `/games/[id]/people/new` | The list field and its preview |

- **Every page and action** starts with `requireAccount()`. An id that isn't a uuid, and a
  game the account can't see, both end in `notFound()`. A signed-out device's request goes
  to the sign-in page before anything else is read; what was typed is lost, which is
  accepted.
- **Every action runs inside one wrapper**, `requireAccount()` included, since checking the
  session also uses the database. It lets redirects and `notFound()` through
  (`unstable_rethrow`) and turns any other error into the form's "Algo salió mal", with
  what was typed. Otherwise the error page would replace the form.
- **Ids in a request** (game and member) are untrusted: the action checks their form, and
  the policies decide.
- **After saving**, creating and editing redirect to the game's page. Adding redirects to
  `/games/[id]?added=4&skipped=1`; the page shows the notice only for whole numbers in
  range. No name ever goes in an address. Reloading shows the notice again, which is
  harmless, as with C1's sign-in notices.
- **Removing** answers in place: the action returns the removed name, the page refreshes,
  and focus moves to the "Juegan N personas" heading above the list, since the button it
  was on is gone. Its notice, success or failure, replaces the one from the address.
- **A list's length** is checked in the browser before sending, and again on the server,
  counting a new line as one character on both. Next.js refuses a request over 1 MB before
  the action runs, so without the first check a huge paste would lose the form.
- **When saving fails**, the action returns what was typed and the errors, and focus moves
  to the first field with one.
- **The preview** is empty while the list would be refused, using the same check as the
  server, so it never promises what won't happen. It updates 300 ms after the last key, so a screen reader isn't interrupted
  at each letter. The page passes the game's current names to it.
- **Caching:** `next.config.ts` adds `/games/:path*` to the pages that are never cached.
- **Errors:** `src/app/games/error.tsx` already covers the pages below it.
- **Logs:** a database error can carry the value that caused it, so these actions log only
  the step, the error's code and its message, never its detail or the names.

### Text and components

New strings go in `messages/es-AR.json` under `games`, `game`, `gameForm` and `people`.
Lists of names, dates and money use `Intl` through next-intl. The new components are
those in prototype.md, as plain React and CSS. No new dependencies.

### Tests

- **End to end:** one test per scenario a person can see, on the phone viewport. **Database
  tests** (Vitest) cover requests at the same time, policies, grants and the clock.
  **Unit tests** cover `src/domain/`.
- **The clock:** functions that need today take the date as an argument, so "Today in
  Buenos Aires" is tested at an exact moment. End-to-end tests run on the real clock, so
  every date they type is worked out from today in Buenos Aires. A fixed date, such as 24
  December 2026, appears only in a game a test puts straight into the database.
- **A failing database:** as in C1, a test takes a grant away from `app` and gives it back
  in a `finally` block. Creating, editing, adding and removing are each tested twice, once
  the page has loaded: without the right to change the table, and without the right to run
  `session_account`.
- **Accessibility:** the axe check runs on every new page, with and without errors.
- **Red proof.** `harness test` runs this change's tests on main's code, where each new
  scenario's test must fail:
  - `npm test` on main runs `test:unit && test:e2e`, so when a unit test can't load its
    new module, the end-to-end tests never run and every proof is weak, as in C1. A small
    chore lands on main first and makes `npm test` run both and fail if either fails.
  - With that, a test that passes on main's code fails the gate. A page that doesn't exist
    yet already answers "No encontramos esta página", so the tests about other people's
    games first show the organizer opening the same address.
  - On main's code nearly every new test fails, and the gate stops a run after 15 minutes.
    Each test's first step waits at most 5 seconds for a page that main doesn't have, so
    they fail fast.
- **Mutation checks:** after each group, a few lines are broken on purpose (a limit off by
  one, a lock or a policy removed) to see a test fail, as C1's reviews showed is worth it.
- **Limits checklist:** each limit is tested exactly at it, one past it, and with requests
  at the same time.

### Reviews

At most two rounds of code review, with the security reviewer in both (maintainer,
2026-12-22). After the second, the maintainer decides on anything left.

## Verification

Run the app against local Supabase and check by hand, at phone size:
- create a game, add one person and then a pasted list, remove someone, edit the details,
  and find the game in My games;
- a form with several errors, a repeated name, and another account's game;
- that the database holds only the names, and no email from the pasted list.

The end-to-end tests cover the other states. The main screens are compared with the
prototype at phone and desktop sizes. The manual VoiceOver pass waits until after the MVP
(T12 in docs/technical-design.md).

## Risks / Trade-offs

- **Nothing deletes a game yet:** → C6 comes before real people use the app. Nothing is
  deployed until then.
- **" y " and " e " split names:** a couple written as "Ana y Juan" becomes two people. → That is
  what the draw needs, and the preview shows it before adding.
- **A real name can be left out as repeated:** two cousins called Juan. → The app says how
  many it left out, and asks for a surname or nickname when it is the only one.
- **Editing in two tabs:** the last one saved wins. → One organizer per game until C9.
- **Removing has no undo:** → so far a person is only a name. C3 and C4 give people data of
  their own, and must add a confirmation then.
- **Names of people who don't know they're in a game:** the organizer writes them. →
  Only that organizer can see them, and C6 deletes them on a schedule.

## Migration Plan

Local only: `supabase db reset` applies the migration in tests and CI. Rolling back is
reverting the change, since no deployed data exists.
