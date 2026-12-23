## Context

See proposal.md for why. What exists already helps:
- everything about a game hangs from its row in `app.games`, with foreign keys that delete in cascade, the pairs in `secret` included;
- every change to a game locks that row first (`changing`, `start_writing`, `draw`), except `reveal`, which notes who looked and locks only the link;
- the organizer reads and writes as the role `app` under row-level security;
- `useFormAction` and `orFailed` handle failures, and log only a step, an error's code and its message;
- sign-in data older than 24 hours, sessions unused for 400 days and sign-in users that never verified are deleted, but only when somebody
  asks for a code or signs in.

`docs/technical-design.md` plans a daily job on Vercel that calls a protected address. This change builds it, with only what C6 needs.

Nothing is deployed.

## Goals / Non-Goals

**Goals:**
- One rule for the deletion date, in one place.
- The app's role can't delete someone else's game, nor one before its time through the cleanup.
- A cleanup that is missed, repeated or cut short leaves nothing wrong.

**Non-Goals:**
- The health check, the watcher of the watchers, and recording that the job ran (technical design, "Running unattended"). Nothing would read them
  until there is a deployment, so they come with it. The first deployment needs them before real use.
- Telling people before a game is deleted (C15), and deleting an account by hand (C10).

## Decisions

### When a game is deleted

| Column | What |
|---|---|
| `games.keep_months` | 1, 3, 6, 12 or 24, checked by the database. 12 for the games that exist |
| `games.delete_on` | A stored generated column: `app.deletion_date(delivery_date, keep_months)` |

`app.deletion_date` adds the months the way Postgres does, which gives the last day of a shorter month. Pages read `delete_on`; nothing
in TypeScript adds months. Since it is generated, moving the delivery date can't leave it behind.

*Alternative:* any number of months, or a date to choose. More to explain and to check, for a choice most people won't touch.

*Alternative:* compute the date in the pages. Two copies of the rule could show one date and delete on another.

### The cleanup

Three functions in the database, each called on its own by the server:

| Function | Deletes |
|---|---|
| `app.clean_up_games()` | Games with `delete_on` up to today in Buenos Aires. Answers how many |
| `app.clean_up_accounts()` | Accounts with no games, last used more than a year ago, and their users in Supabase Auth. Answers how many |
| `app.clean_up_sign_ins()` | What `delete_expired`, `delete_expired_sessions` and `prune_unverified` already delete |

- They run in that order, so an account goes on the same day as its last game. Each is its own transaction: one that fails
  is logged and doesn't stop the others.
- They take no parameters and run with the owner's rights. The app's role can call them, but can't choose what they delete.
- The work of the first two is in functions of the same name in the schema `secret`, which take the moment and which `app` can't reach. The ones above call them with
  `now()`. Tests, as the owner, run them at 22:30 on a given day. Both get the date in Buenos Aires from one function, `secret.today(moment)`.
- An account with a code sent or pending in the last 24 hours is skipped, by the rule `prune_unverified` already uses. Otherwise a person coming back would be told
  that the right code is wrong.
- If somebody moves the date while the cleanup waits for the game, Postgres looks at the row again and leaves it.
- An account being used to create a game is locked, so the cleanup skips it.
- `prune_unverified` deletes up to 20 users each time. At most 20 a day can be created, so it keeps up.

**Lock order.** Deleting a game locks the game, then its people, links and the rest. Deleting an account locks the account, then its sessions. Whatever else touches two of these
has to go in the same order, or the two can wait for each other until Postgres ends one:
- `reveal` changes to lock the game first, with `for key share`, so people who look at the same time don't wait for each other;
- `session_account` and `start_session` update the account before they delete or change any session.

Tried on local Postgres on 2026-12-23, in a transaction that was rolled back and in a throwaway database:
- deleting a drawn game of 50 people with 2,450 choices and 1,000 wishes, as `app`, took about 6 ms and left nothing. Another account's request
  deleted nothing;
- with two cleanups waiting for a game whose date was being moved, the game stayed, another that was due was deleted once, and both ended well;
- an account that was creating a game at that moment was kept;
- deleting an account also deleted its user in Auth, where the email is stored too;
- with a pause added to widen the moment, `reveal` as it is today and a deletion ended in a deadlock, as the spec review found, and so did a session updated before its account. In
  the order above, neither did.

*Alternative:* `pg_cron` inside the database. It needs no address and no secret, but the plan's later steps (emails, checking GitHub)
need the app, and the call from outside is what keeps the free database awake.

*Alternative:* also hide a game from its date on, before the cleanup deletes it. It would add a condition to every function that reads a game, to
gain some hours. The pages say a date, and the spec says that the first cleanup from that date on deletes it.

### The address and its trigger

`GET /api/daily`, called by Vercel with `Authorization: Bearer <CRON_SECRET>`.

- The secret is at least 32 characters. If it is missing or shorter, every call is refused and the log says why. Both sides are hashed and
  compared in constant time.
- It answers 401 when refused, 500 if any part failed and 200 otherwise, with no details, and is never cached.
- It logs one line: how many games and accounts were deleted.
- `vercel.json` schedules it at 07:00 UTC. The free plan runs it at some point in that hour, which is between 4 and 5 in the morning in Buenos Aires.
- Checked in Vercel's docs on 2026-12-23: the free plan allows daily jobs; a failed call isn't retried; one can be missed or arrive twice. Cron Jobs are marked as legacy, to be
  replaced by Schedules, which are in beta, and no end date is given. The address works with either: Schedules can also send a `GET`.

### Deleting by hand

- `/games/[id]/delete` asks. It is a page, not a dialog, so it works before the scripts load and has room for what is lost.
- `app` gets the right to delete games. The policy that already covers its games limits it to the organizer's own. Everything else goes in cascade, which row-level
  security doesn't stop, so the policies that keep people in a drawn game don't get in the way.
- After deleting it opens `/games?deleted`. If the account has no such game, whether it was deleted, never existed or is someone else's, it opens `/games?gone`. Neither word says
  which game.
- Whoever has the game open gets what they get today for a game or a link that doesn't exist.

### The form

- `keep` is a native list with 5 options. The server accepts only those 5 numbers.
- When `keep` changes, `editGame` asks the database for the new date under the game's lock and refuses it if it is tomorrow or earlier: the cleanup runs before
  dawn, so a game due tomorrow would go that same night. Changing the delivery date can't cause it, since a new one is today or later and the shortest time is a month.
  "Today" is the one `editGame` already takes as a parameter.
- `readGameForm` was already over the complexity limit. Reading the budget moves to a function of its own, so that the new field doesn't make it worse.

### When an account was last used

`accounts.last_used_on` is a date, with no time. `start_session` and `session_account` move it on, at most once a day. Sessions can't tell it: signing out
deletes them. Existing accounts start on the day of the migration. The page of a link looks at the account before anything else, so opening any link moves it, also
one that this device already holds. Participants' own pages don't look at the account, so opening one by its address doesn't; making them do so would
tie a person's account to the game they play in, which the app doesn't record.

### Text

New strings go in `messages/es-AR.json`. The page of a link that doesn't work gives one more reason, the same for everyone, so it doesn't say
that a game existed. The facts of a game are one component, so the organizer's and the participants' pages show the same date.

### Tests

- **Database tests** cover the rule for the date, the edges of each time (the day before, the day, the days after; 364 and 367 days), what each role may do, a full game of 50 deleted
  within a second, and the moments when two things happen at once.
- **"Nothing remains"** looks for the ids in every column of every table in `app` and `secret`, listed from the database's own catalogue, so a table added later is
  covered too. It first finds them there before the deletion.
- **The address** is tested by calling it on the running app, and its handler with no secret and with a short one.
- **A time that ends tomorrow** is tested on `editGame` in a database test, with a fixed today and fixed delivery dates. Relative to the real today it can't be set up on some 12
  days a year: no delivery date plus a month gives, for example, 31 December.
- **Two things at once** are tested with a pause that widens the moment, in both orders: a reveal and a deletion, and a visit and the deletion of its account.
- **Days pass by moving the stored dates,** not the clock, and dates in scenarios are relative to today where a form or the cleanup compares them with it. Test games with fixed delivery dates move to dates relative to today, so a cleanup in a test never finds
  them due.
- **Failures** use a trigger that raises an error in one table, as earlier changes do. These files run alone.
- **Access checks** are broken on purpose once, to see their tests fail.

### Reviews

At most two rounds of code review, with the security reviewer in both.

## Verification

Run the built app against local Supabase and check by hand, at phone size, with a browser for each person:
- as Ana, create a game kept for 3 months, and see the date on her pages and on Juan's; move the delivery date and see it move;
- try to keep a delivered game for a time that already passed;
- draw it, delete it, and see what Juan's open page, his link, another tab of Ana's and the game's address show;
- set another game's date to yesterday, call the address without the secret and with it, and look for anything left in the database;
- leave an account unused for more than a year, clean up, and sign in again with the same email;
- read what the app wrote to its log all along;
- each form once with `npm run dev` too, since C3 had a fault only there.

The main screens are compared with the prototype at phone and desktop sizes.

## Risks / Trade-offs

- **The cleanup stops and nobody notices:** → games would stay past the date the pages show. The health check that comes with the first deployment will watch it. It is a condition for real use.
- **An organizer deletes a game by mistake:** → decided by the maintainer: gone at once. The page says so in bold, and it takes three taps from the game.
- **People lose access without warning:** → every page shows the date, and the page that asks tells the organizer to tell them. Emails come with C15.
- **Someone else on the organizer's device deletes a game:** → accepted. A signed-in device can already do everything the organizer can.
- **Someone asks for a code at the very moment their unused account is deleted:** → the code may be refused, and the next one makes a new account. Once a code is out, the
  account is kept.
- **A participant who is signed in, and for a year only opens their page by its address, loses the account:** → they lose only that they were signed in. When accounts keep games people
  play in (C10), those games have to count.
- **Backups, once there are any, keep a deleted game for up to 7 days,** and restoring one brings it back: → the backups' own change has to delete again after a restore. Noted in the
  technical design.
- **Vercel ends Cron Jobs:** → the address doesn't depend on them. Moving to Schedules changes `vercel.json`.

## Migration Plan

Local only: `supabase db reset` applies the migration in tests and CI. Rolling back is reverting the change, since no deployed data
exists. The first deployment sets `CRON_SECRET`; until then the address refuses every call.

## Open Questions

None.
