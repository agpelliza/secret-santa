## Context

See proposal.md for why. C1 and C2 left the patterns this change follows:
- the server connects as the role `app`; `withAccount` records who is asking, and row-level
  security checks it;
- actions run inside `orFailed`, which logs only a step, an error's code and its message;
- every change to a game runs in `changing`, which locks the game's row;
- `src/proxy.ts` renews the session cookie on each visit, without using the database.

`docs/technical-design.md` (Identity) decided how links work: one link, one device, used up
by the tap and not by opening. This change settles the details, and differs in these points,
which that document will then say:
- **a link is remade from a key, not stored as a hash.** The organizer must be able to send
  the same link again (maintainer, 2026-12-22), which a hash can't do;
- **an unused link also shows the organizer's name,** and a used one shows only that, since
  the person has to know who to ask;
- **a new link always replaces the old one** for now (maintainer, 2026-12-22);
- **a link's device isn't a row in `sessions`.** That document gave participants and accounts
  the same device session. Here the link itself holds its one device, in a cookie of its own,
  so `sessions` stays for accounts only, and there is no "last used" and no expiry on the
  server;
- **participants read through functions, not policies** (reasons below).

Nothing is deployed.

## Goals / Non-Goals

**Goals:**
- One check, in the database, for what a device may see. C4 and C5 build on it.
- No way for a link to be used up without its person getting in.

**Non-Goals:**
- A second device per person, asking for a link in the app, signing a link's device out from
  itself, and a list of games for link devices.
- A `phase` column. Where a game stands follows from its links, and later its draw.

## Decisions

### The link

`/join/<token>`, where the token is 43 characters: the base64url form of the link's 16-byte
random id followed by the first 16 bytes of HMAC-SHA256(`LINKS_KEY`, `"link:"` + id).

- The server checks the HMAC in constant time before it asks the database anything. A token
  that isn't the exact encoding of 32 bytes is refused, so a cut link never works by luck.
- The database holds only the id. A leaked database can't rebuild a link without the key,
  and a leaked key is useless without the ids.
- 122 random bits (a version 4 uuid), and a 128-bit check, can't be guessed, so there is no limit on tries.
- `LINKS_KEY` is a new server secret of 32 bytes or more, read in `src/server/env.ts` and
  written locally by `tests/support/env.mjs`, as `LIMITS_KEY` is. Without it, links and the
  game's page fail with the error page. Changing it stops every link sent so far, used
  ones included. A device already in keeps its access, but only through its page's own address.

*Alternative:* store the token encrypted. Same protection, more parts. *Alternative:* store
the token as it is. A leaked database would then open every unused link.

### The table

One migration adds `app.links`, one row per person but the organizer:

| Column | What |
|---|---|
| `id` | The link's random uuid |
| `member_id` | Whose it is. Unique, and deleted with the person |
| `sent` | Whether the organizer sent it |
| `device_hash` | The device that confirmed it, or null |
| `used` | Generated: whether `device_hash` is set, so the server's role can know that and no more |

No times are stored, because no screen shows them.

- Adding people inserts their links in the same transaction. The migration adds one for each
  person already in a game.
- **A new link** is a delete and an insert, inside `changing`: the new row has a new id, and
  nothing sent or used. It is offered even for a link never marked as sent, because saving that
  can fail and the link may be out. The delete names the link and the state the organizer saw
  (its id, and whether it was used). If it finds nothing, no link is made, and the page says why:
  the person joined, with that link or a newer one; or has a newer link; or is gone.
- **Where a link stands:** used, then "Ya entró"; else sent, then "Todavía no entró"; else
  "Falta mandarle el link". A link can be used without counting as sent, if saving that failed.
- **Grants to `app`:** select on `id`, `member_id`, `sent` and `used`; insert on
  `member_id`; update on `sent`; delete. It can't read or write a device. The policy lets
  an account reach the links of the people in its own games, never one for the organizer.

### The device

- **`__Host-device`:** 32 random bytes, a cookie like the session's (HttpOnly, Secure,
  SameSite=Lax, 400 days). The database keeps its SHA-256 on each link the device used, so one
  device can hold several people's links. It is separate from the session cookie, so signing
  in or out doesn't touch it.
- **`src/proxy.ts` sets it when `/join/…` is opened, and renews it on `/join/…` and
  `/play/…`.** Having it before the tap matters: if the answer to "Sí, soy yo" is lost, the
  link is already tied to a value this browser holds, and opening it again lets the person in.
  A preview server gets a cookie too, throws it away, and no link knows about it.
- **Confirming without the cookie** doesn't use the link, since that browser couldn't come back.
  The message says to open the link again, which sets the cookie if it was only cleared, or to
  use another browser.
- There is no server-side expiry: access ends when the link is replaced, the person is
  removed or the game is deleted.

### What a device may see: three functions

Participants aren't accounts, so the policies above give them nothing. Three security-definer
functions, the only way in, are granted to `app`:

- **`open_link(id, device, account)`** says where the link stands for this device and returns
  only what that screen shows:

| Answer | When, in this order | Returns |
|---|---|---|
| `here` | this device used it | the person's id |
| `organizer` | the account organizes the game | the person's and game's ids, the person's name, and whether the link was used |
| `elsewhere` | another device used it | the organizer's name |
| `unused` | otherwise | the person's, organizer's and game's names |
| no row | no such link | nothing |

- **`use_link(id, device, account)`** ties an unused link to the device, unless the account
  organizes the game, and returns the person's id. One `update … where device_hash is null`
  decides, so of two devices at the same moment one gets no row. For the device that already
  holds the link it returns the id again.
- **`participant_game(member, device)`** returns the game's details and its people's ids, names,
  and who organizes and plays, or nothing if that device doesn't hold that person's link. It
  never returns where anyone's link stands.

*Why functions and not policies:* a participant may read a few columns about other people, and
policies filter rows, not columns. Policies on `games` and `members` that look at `links`,
whose own policy looks at `members`, would also refer to each other without end.

Tried on local Postgres on 2026-12-22, in transactions that were rolled back: another account
sees and deletes no link, `app` can't read or clear a device, a new link asked for with an
out-of-date state replaces nothing, a second device gets no row, and
after a new link the old id and the old device get nothing.

### Pages and actions

| Page | What |
|---|---|
| `/join/[token]` | The question, or one of the other answers. `here` redirects to `/play/…` |
| `/join/[token]?no` | "Este link es de Juan", only for an unused link |
| `/play/[member]` | The participant's page. `?joined` adds the welcome notice |
| `/games/[id]` | Gains where each link stands, "Mandar link" and the options |

- **Opening never writes to the database.** Only the action behind "Sí, soy yo" does, so
  previews and scanners use nothing up.
- **The confirm action** checks the token again, reads the device cookie and the account, calls
  `use_link`, and redirects to `/play/<person's id>?joined`. The redirect replaces the link's
  address in the history. With no row back, it reloads the link's page, which shows why.
- **An id in `/play/…`** isn't a secret: without the device's cookie it opens nothing.
- **Link not working** is a normal page with a 404 status, the same for every cause. The same
  screen answers `/play/…`.
- **Metadata:** the title is always "Amigo invisible", with a general description, so previews
  carry no names.
- **Headers:** `/join/…` and `/play/…` get `private, no-store` and `X-Robots-Tag: noindex`.
  `Referrer-Policy` changes from `no-referrer` to `same-origin` on every page. Other sites still
  get nothing. The old value makes browsers send a plain form with `Origin: null`, which Next
  refuses, so any form sent before the scripts load got "Internal Server Error". The test in
  `tests/e2e/home.spec.ts` that expects the old value changes with it.
- **Inside another app:** the server looks for `Instagram`, `FBAN`, `FBAV`, `Messenger`,
  `TikTok` or `musical_ly` in the browser's name. It is advice only, so a wrong guess blocks
  nobody. WhatsApp and Gmail aren't detected, because they don't say so reliably.
- **Errors:** each new route gets an `error.tsx` with the existing error screen.
- **Dropped connections:** an action whose request gets no answer is rejected in the browser, and
  React then replaces the page with the error screen. So one small helper gives a form two ways
  in. Its `action` stays the server action, which works before the scripts load. Once they have,
  `onSubmit` calls the same action itself, lets Next's redirects through (`unstable_rethrow`) and
  turns anything else into the form's usual failure. The link's page, the options, and C2's two
  game forms use it, and sending catches the same way. The sign-in forms stay as they are.
  Tried on 2026-12-22 with a production build and a throwaway page: it answered and redirected
  with and without scripts, and a dropped request kept what was typed and worked on the next tap.
  "Mandar link" and the options need scripts, since sharing, copying and a modal dialog do.
- **Creating a game** isn't safe to repeat, and a game can't be deleted yet (C6), so its form has
  a message of its own for a dropped connection. The other changes are: a name already in the
  game is left out, and an edit, a removal or a confirmation gives the same result twice.

### Sending

- The game's page gives each row its token, only while the link is unused. The browser builds
  the message when "Mandar link" is tapped, with `location.origin`, so no address is
  configured and no request header is trusted. Having it ready also matters because browsers
  allow sharing and copying only right after a tap.
- It tries `navigator.share({ text })`, then `navigator.clipboard.writeText`, then shows the
  message. Closing the share menu (`AbortError`) stops there.
- While that is going on, more taps do nothing. This matters: a second `share` during an open
  one is refused with an error that would otherwise lead to copying.
- Then an action sets `sent` for that link's id, so a page left open can't mark a newer link as
  sent. If that id is gone, the action says whether the person has a newer link, joined with a
  newer link or was removed, and the row or the page says that the link just sent doesn't work. If the person joined
  meanwhile, the refreshed row says so.
- **"Copiar link"** inside another app's browser copies in the same way, and shows the link in a
  read-only field if it can't.
- **The organizer can open any unused link** from a browser where they aren't signed in. It is
  the accepted risk in proposal.md. The person sees that their link was used.

### Removing, and the options

A native modal dialog with C1's look, one per page, filled in for the person whose "⋯" was
tapped. Its two buttons are forms for `remove` and `newLink`, both through `orFailed`. On a
failure the dialog closes and the page's notice shows it.

### Logs

The actions log a step and an error's code and message, as in C2. Tokens and names are never
in them. The host's own request log does record addresses, unused links included: an accepted
risk in proposal.md, for the maintainer to approve with it.

### Text and components

New strings go in `messages/es-AR.json` under `link`, `play` and `game`. Counts use ICU
plurals. The new components are those in prototype.md. No new dependencies.

### Tests

- **End to end:** one test per scenario a person can see. A second device is a second browser
  context, and "what the server sent" is checked on the raw answers, not the screen.
- **Sharing:** headless Chromium has no share menu, so tests put in a fake `navigator.share`
  that picks, closes or fails. Copying uses the real clipboard, with permission.
- **Database tests:** the table's grants and policy, and each function for each kind of device
  and account. Two devices confirming at once run as two connections, many times.
- **Unit tests:** the token: right, cut, one bit changed, another key, not base64url, not
  canonical; and the browsers' names.
- **Before the scripts load:** a browser with scripts turned off confirms a link, and also sends
  the sign-in form.
- **Dropped connections:** the browser test cuts the action's request, once before it reaches the
  server and, for confirming, once after.
- **Failures:** as in C2, a grant is taken from `app` and given back.
- **C2's tests that remove someone** now go through the options. They keep their scenario ids.
- **Red proof:** the scenarios of the games and participants specs that C3 doesn't change
  aren't part of it. On main, `/join/…` answers "No encontramos esta página", so the tests about
  links that don't work first show a good link working. The page of a game with only its
  organizer already says nothing about who joined, so that test first adds a person, sees
  "Todavía no entró nadie.", and removes them.
- **Limits and races:** each is broken on purpose once, to see its test fail.

### Reviews

At most two rounds of code review, with the security reviewer in both, as agreed for C2. After
the second, the maintainer decides on anything left.

## Verification

Run the built app against local Supabase and check by hand, at phone size:
- as Ana, send Juan's and Vale's links; as Juan, in a second browser, open, confirm, close and
  open again; try the same link in a third browser;
- make a new link for Juan: his browser loses access, the old link doesn't work, the new one
  does; remove Vale and open her link;
- open Juan's link as Ana, and with Instagram's browser name;
- that the database holds no token and no device value, only the id and the hash.

The main screens are compared with the prototype at phone and desktop sizes. The manual
VoiceOver pass waits until after the MVP (T12 in docs/technical-design.md). Sharing through a
real phone's menu can't be tested here, since nothing is deployed: it waits for the first
deployment, before real people use the app.

## Risks / Trade-offs

- **Whoever confirms first gets in, the organizer included:** → the person finds out at once,
  and a new link puts it right. Accounts avoid it (C10).
- **A person clears their browser's data, or changes phones:** → they ask for a new link.
- **Two people who share a browser can open each other's page:** → that is what sharing a
  browser means. Each can use their own device instead.
- **An app's own browser we don't recognize:** → the person confirms there, later finds the link
  used in their real browser, and asks for a new one.
- **Losing `LINKS_KEY`:** → no link sent so far opens any more. People already in can still use their
  page's own address, but everyone needs a new link.

## Migration Plan

Local only: `supabase db reset` applies the migration in tests and CI, and
`node tests/support/env.mjs` writes the new key. The deployment chore sets `LINKS_KEY` in
production. Rolling back is reverting the change, since no deployed data exists.

## Open Questions

None.
