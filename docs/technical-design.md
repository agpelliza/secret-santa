# Technical design

Status: **draft, revised after an independent architecture review**. How the
whole app is built, hosted and kept running. Each change's `design.md` points
here and covers only what is specific to it. Builds on the
[brief](product/brief.md), the [UX overview](product/ux.md) and the
[capability map](product/capabilities.md). Open choices are in
[Decisions](#decisions).

Facts about third-party services were checked on 2026-12-13, some from the
providers' own documentation and some from secondary sources (listed at the end).
Re-check them against each provider's own pages before relying on an exact
number.

## Constraints

| From | Constraint |
|---|---|
| `harness.yaml` | Free (`cost.mode: free`); services limited to GitHub, Supabase, Resend and Vercel; personal data; TypeScript, Next.js, React, Supabase, Resend, Vitest, Playwright |
| Brief | Phone first, installable without a store (PWA); Spanish (Argentina) first; WCAG 2.2 AA; minimum data; deletion on a schedule; runs unattended after launch |
| Usage | Small groups (3–30 people), a handful of games a year, almost all in November and December. Idle the rest of the year |

## Architecture

```mermaid
flowchart LR
  phone["Phone or computer<br>(browser or installed app)"]
  subgraph vercel["Vercel (Hobby)"]
    next["Next.js app<br>pages, server actions, API routes"]
    cron["Daily job"]
  end
  subgraph supabase["Supabase (Free)"]
    auth["Auth<br>verifies email codes"]
    db[("Postgres<br>row-level security")]
  end
  resend["Resend<br>email"]
  gh["GitHub<br>code, gate, updates, health check, backups"]

  phone -- HTTPS --> next
  next -- server only --> auth
  next -- server only --> db
  auth -- SMTP --> resend
  next -- API --> resend
  cron --> next
  gh -. checks .-> next
  cron -. checks .-> gh
```

One Next.js app does everything: pages, server-side logic, and the daily job.
The browser only ever talks to the app; it never reaches Supabase directly.
Supabase holds the data and checks email codes. Resend sends every email. There
is no other server.

An independent review challenged the platforms against free alternatives,
including Cloudflare Workers with D1, Netlify, Firebase and other email
providers. It kept them: switching would lose Next.js, Postgres's row-level
security and ready-made email codes, to gain mainly freedom from Supabase's
inactivity pausing, which the daily job handles.

## Stack decisions

| Area | Decision | Why | Alternatives considered |
|---|---|---|---|
| App | Next.js (App Router), React, TypeScript, server actions for writes | Already chosen; one codebase for pages and server logic; Vercel runs it with no setup | Remix or SvelteKit: no gain worth leaving the allowed stack |
| Hosting | Vercel Hobby | Free for personal, non-commercial projects; preview deploy per branch | Cloudflare: not in the allowed services, and would mean leaving Next.js |
| Data | Supabase Free Postgres, reached only from the server through the connection pooler | Row-level security as a second check behind the app's own | Firebase: not allowed, weaker for relational data such as exclusions |
| Sign-in codes | Supabase Auth, used only to send and verify the 6-digit code | Ready-made code sending and expiry. Its attempt limits count per IP address, and every call comes from our server, so the app adds its own (see [Identity](#identity)) | Writing our own: small, but security code we'd have to get right |
| Sessions | The app's own device cookies, one for accounts and one for links (see [Identity](#identity)) | The same idea for both; survives installing on iPhone | Supabase sessions: single-use refresh tokens break when Safari and the installed app share them |
| Email | Resend, also as Supabase Auth's SMTP | Already chosen; Supabase's built-in email is for testing only | Brevo: not allowed, and rewrites Gmail senders |
| Region | Supabase in São Paulo (`sa-east-1`); Vercel functions in São Paulo (`gru1`) | Closest to Argentina; the data stays in one region | US regions: slower for every request |
| Languages | `next-intl`, messages in `es-AR` (default) and `en` | Plurals, dates and currency by locale; works with the App Router | Hand-rolled: plurals and formats get fiddly fast |
| Install | Web app manifest and a minimal service worker that caches only the app shell and an offline page | Installable on iPhone and Android; never stores anyone's data offline | Offline-first: not needed, and caching personal data adds risk |
| Email content | Plain templates in the codebase, one per email and language | Fewer dependencies to keep updated | React Email: nicer to write, one more thing to maintain |
| Tests | Vitest (unit and database), Playwright (end to end), both writing JUnit for `harness test` | Already chosen | — |

The rule throughout: **fewer dependencies**. Each one is something to update
for years with nobody watching. Domain logic (the draw, permissions, parsing)
is plain TypeScript and SQL, not tied to Next.js, so Next.js upgrades stay
mechanical.

## Identity

Both ways in end the same way: a cookie the app issues itself, holding a secret that
never changes.

- **An account's device session:** a random 256-bit secret in a cookie the server sets:
  `HttpOnly`, `Secure`, `SameSite=Lax`. The database keeps only its hash, the account
  it belongs to, and when it was last used. Each visit renews the cookie's lifetime (browsers cap it at about 400 days). A remembered device stays in
  until the person signs out or the session is revoked.
- **A link's device:** a cookie of its own, `__Host-device`, made the same way. The
  database keeps its hash on each link the device used, so one device can hold several
  people's links, and signing in or out doesn't touch it. The server sets it when a link
  is opened, before the tap: if the answer to "Sí, soy yo" is lost, opening the link again
  still lets the person in. It has no expiry on the server: access ends when the link is
  replaced, the person is removed or the game is deleted.
- **Why not Supabase sessions:** their refresh tokens can be used only once.
  When an iPhone user installs the app, Safari copies its cookies into the
  installed app, and from then on both hold the same token: whichever uses it
  second ends the session. A secret that never changes has no such problem, so
  installing the app keeps the person in.
- **Personal links: one link, one device** (D10, decided 2026-12-13):
  - each link carries a random id and a code made from it with `LINKS_KEY`, a secret kept
    outside the database. So the organizer can send the same link again, and the database
    alone can't rebuild one. Changing the key stops every link sent so far;
  - opening the link changes nothing. It shows "¿Sos Ana?" first. Message apps
    and email scanners open links to build previews or check them, and must not
    use up the link;
  - tapping "Sí, soy yo" claims the link for that device, and takes the link out of the
    address bar. The device keeps working from then on, including as an installed app,
    because the copied cookie carries the same secret;
  - opening a claimed link anywhere else shows "Este link ya se usó en otro dispositivo"
    and names the organizer, to ask them for a new one by message. An account, which works
    on any device, comes with C10;
  - the organizer can't use up someone's link by mistake: signed in, they see whose it is;
  - so someone who gets hold of a link after its owner used it sees only the
    organizer's name.
- **What an unclaimed link shows:** the participant's name, the
  organizer's and the game's, with "Sí, soy yo" and "No soy yo". No recipient, profiles,
  wishes, clues or other people. Everything secret is behind the claim, so
  **whoever sees a recipient has claimed the link**, and that locks every other
  device out. The page is never cached or indexed.
- **Why the claim waits for the tap:** previews and scanners don't open the
  link on the person's device. WhatsApp and iMessage build previews on the
  sender's phone or on their servers; email services check links on their
  servers. Claiming on open would hand the link to that machine, whose cookie is
  then thrown away, and the real person would find it already used, nearly every
  time.
- **What one device per link guarantees:** at most one device ever sees the
  recipient, and if it wasn't the owner's, the owner finds out the moment their
  own device is refused. It can't stop the first person who taps "Sí" from
  seeing; no link can. Someone who needs that guarantee uses an account.
- **A new link replaces the old one** (maintainer, 2026-12-22): the old link stops working
  and the device that used it loses its access. It is the only kind of new link for now, so
  a participant uses one device at a time. The organizer makes it from the person's
  options, and it replaces only the link they were looking at: if the person joined
  meanwhile, nothing changes and the page says so. A link for a second device, and asking
  for one inside the app, can come later.
- **The remaining risk is built-in browsers.** WhatsApp, Instagram and the Gmail
  app on iPhone can open links in their own browser, with cookies separate from
  Safari's or Chrome's. Confirming there claims the link for that built-in
  browser, and the person's real browser later sees "already used". The
  confirmation screen detects the built-in browsers it can, and asks the person
  to open the link in their browser first. Anyone caught out asks
  for a new link.
- **Accounts:** the person types their email, Supabase Auth sends a 6-digit code
  (not a magic link: on iPhone, links open in Safari, not the installed app), and
  the server verifies it. The app then creates its own device session and
  discards Supabase's. Each remembered device stays signed in, so no new code is
  needed until the person signs out (accounts decision, 2026-12-13).
- **Guessing codes:** Supabase limits verifications per IP address, and every
  verification comes from our server, so that limit would be shared by everyone.
  The app counts tries itself, per email and per network address: after 5 tries
  a code stops working and the person asks for a new one, and a network address
  with 30 failed checks in an hour can't check codes or ask for them. Codes
  expire after 10 minutes. A network address is an IPv4 address, or an IPv6
  address's /64 prefix. The counts keep only keyed hashes (HMAC-SHA256 with a
  server secret), never an email or an address.
- **Asking for codes:** per email, one a minute and five an hour; per network
  address, 20 requests an hour, refusals included; across the app, 30 code emails
  a day, of which at most 20 go to emails with no account, so existing accounts
  always keep at least 10. A refused request sends nothing, creates nothing and
  stores only the network address's keyed hash. The numbers are constants in one
  migration (organizer-sign-in's design has the details).
- **No public sign-up.** Supabase's own sign-up is turned off, so nobody can
  create a user, with a password or otherwise, by calling Supabase directly. The
  first time an email is used, the server creates the Supabase Auth user with the
  admin API, then asks Supabase to send the code. The app's own account is created
  only once the code is verified.
- **Unverified Auth users are pruned:** an Auth user created for a code that was
  never verified is deleted after an hour, if it has no account, no code sent in
  the last 24 hours and no request in flight. Pruning runs on code requests and in
  the daily cleanup. Auth's audit log entries older than 24 hours go too.
- **Unused accounts are deleted** (C6): one with no games that nobody used for a year goes with its sessions and its
  Supabase Auth user. The app keeps the date it was last used, with no time (`accounts.last_used_on`), because signing out deletes
  the sessions. An account with a code on its way is kept, or the right code would be refused.
- **Accepted risks** (maintainer, 2026-12-14): when the new emails' daily share is
  used up, the answer shows whether an email has an account; someone who knows an
  email can use up its codes for an hour, or, with several network addresses, the
  day's codes (to be fixed by design later, T10); a code guessed directly on Auth's
  `/verify` uses up someone's code but gives nothing the app accepts (to be fixed by
  design later, T11); a stolen device cookie works until its owner signs out
  everywhere.
  Remembered devices mean most people rarely need a code. organizer-sign-in's
  design lists them in full.
- **Moving to an account** (D13): the participant verifies an email code, and the
  server ties their game membership to the account. Their device keeps its access.
- **No anonymous Supabase users.** Supabase Auth holds only accounts, so there
  is nothing to clean up for link users, and no per-IP sign-up limit to hit.

## Data

The main tables, in outline. Every table that belongs to a game has `game_id`
and is deleted with it.

| Table | Holds | Notes |
|---|---|---|
| `games` | The account that organizes it, name, delivery date, budget range; when it was drawn, whether with the organizer's own list, and whether an earlier try couldn't be done and named people; how many months to keep it (`keep_months`) and the day it is deleted (`delete_on`); later language | Built in C2, the draw in C5, deletion in C6. The database works out `delete_on` from the delivery date, so moving that moves both. An account with games can't be deleted until C10 decides how |
| `members` | A person in a game: name, whether they organize it and whether they play, and the order they were added in; later email, co-organizers, guardian and account once linked | Built in C2. Names are unique in a game, in any letter case. Dependents are members with a guardian |
| `links` | One row for each person but the organizer: a random id, whether it was sent, and the hash of the device that used it | Built in C3. A new link is a new row in place of the old one, and says so (`renewed`). The app's role can see whether a link was used, never by which device |
| `sessions` | Device session hash, account, created, last used | Accounts only; a link holds its own device. Deleted on sign-out and with the account |
| `profiles`, `wishes` | A person's text about themselves; their wishes, one row each | Built in C4. The app's role has no rights on them, only functions that check who asks |
| `suggestions` | Pairs the organizer suggested to separate, stored once | Built in C4. Under the organizer's policies |
| `choices` | What a person saved about each other person: marked or not, and with which link | Built in C4. Closed to the app's role, like `profiles`. See "Who can see what" |
| `account_profiles` | The profile an account carries to new games (D20) | Deleted with the account |
| `secret.pairs` | Who gives to whom, one row for each giver; later the draw's version | Built in C5. The secret. See below |
| `secret.seen` | With which links it was seen who a person gives to | Built in C5. No time and no device. Only the person's own page says how many |
| `secret.clues` | Giver, recipient, text, time | Reveals pairs too, so it gets the same protection |
| `outbox` | Emails waiting or sent: type, recipient, game, state, bounce | Never holds a recipient's name. Visible to admins only |
| `admin_access` | Each time an admin reads secret data: who, what, when | Kept for the life of the game |

### Rules and limits

What a name, a pasted list, a date or a budget may be is written once, in
`src/domain/`, without Next.js or the database. The browser's preview and the
server run the same code, and the database's own checks repeat the rules.

An account has at most 20 games, and a game at most 50 people. Creating a game
takes a lock on the account, and changing one locks its row, so the limits also
hold when requests arrive together.

### Who can see what

The server connects as a database role that cannot bypass row-level security.
Each request from an account runs in a transaction that first records who is asking
(the account, taken from its device session), and the policies check that.

A participant with a link isn't an account, so the policies give them nothing. They read
through a few database functions that take their device's hash and return only what the
screen shows: where a link stands, and the game of a person whose link that device used.
Policies choose rows, not columns, and a participant may see only some of what the game
holds about others: never whose link was sent or used.

The same kind of function is the only way to write or read what people write about themselves
and whom they chose not to be drawn with (C4). Each takes one proof: the device that holds the
person's link or, only for the organizer's own row, the account that organizes the game. Pages
under `/play` pass only the device and pages under `/games` only the account.

**Exclusions.** What counts for a person about another is what they saved, or else whether the
organizer suggested the two. A pair is kept apart if it counts for either; the draw reads it with
that rule (guardians and their dependents are implied, not stored). Nobody but the person sees
what they saved, nor whether they saved. After a new link it still counts, but it isn't shown:
whoever holds the new link may not be them. The page says that an earlier choice may count,
whether or not there is one, and saving again replaces it.

Supabase's public data API is turned off, so nothing reaches the tables
except through the app.

### Keeping pairs secret

Decided 2026-12-13: **organizers and co-organizers must never see pairs.
Admins may see everything**, since they may need to solve unusual cases.

- `pairs` (built in C5) and `clues` live in a separate `secret` schema. The app's role has no
  rights on them at all. The only way in is a few database functions:
  - a person's own recipient (`app.reveal`), with the same proof as their own profile,
    and later their dependents' if they are a guardian;
  - the clues a participant received, without the sender;
  - for admins only, the full data, and each call is recorded in
    `admin_access`.
- An organizer who plays gets only their own recipient. Database tests check, for every
  function and table, that organizers and co-organizers get nothing about pairs.
- **No email ever names a recipient.** Emails say that something happened and
  ask the person to open the app. Resend keeps copies of sent emails for some
  days, and families share inboxes, so emails can't carry the secret.
- The outbox can still hint at pairs (who got "your recipient changed"), so only
  admins can read it. Organizers see only whether each person's invitation was
  sent or bounced.
- The privacy notice says plainly that platform admins can see everything,
  and that they do so only to solve problems, with each look recorded.

### The draw

Built in C5.

- Runs inside the database, in one function (`app.draw`), so the server never reads
  what people chose nor writes the pairs. It locks the game's row first, and
  checks the game is still waiting for a draw. Two requests at once get one draw, not two.
- Uses a cryptographic random source.
- Algorithm: an exact method (augmenting paths) says whether it can be done and, if not,
  who could be left with nobody. If it can, it shuffles until every exclusion holds, up to
  300 times, which makes every valid result equally likely. If no shuffle works, the exact
  method runs in random order. Partial redraws after a dropout can use the same.
- When the organizer's own part (suggestions, then their own marks) already makes it impossible, the answer
  says that and doesn't depend on what others chose. Otherwise names are given once in a game, stored,
  and repeated from then on.
- With the organizer's own list, which needs an earlier failed try, only the suggestions count.
- The draw closes the list of people, who plays, the suggestions and the choices. The app's actions
  check it under the same lock, and policies and a trigger check it again.
- Database tests draw thousands of random groups. They check
  that everyone gives once, receives once, never to themselves, never across an
  exclusion, that results are spread evenly, and that those named match an exhaustive search.

### Deleting

Built in C6.

- Everything about a game hangs from its row, so deleting the row deletes it all, the pairs included. No list of
  deleted games is kept. A database test looks for the ids in every table there is, so a new table that keeps something
  behind fails it.
- The app's role may delete only the games of the account that asks. The cleanup's functions take no parameters, so
  the app can start them but can't choose what they delete.
- **Lock order:** whatever touches a game and what hangs from it locks the game first, and whatever touches an account and its
  sessions updates the account first. Otherwise a deletion and a visit could block each other.

## Scheduled work

Vercel calls `GET /api/daily` once a day (`vercel.json`, 07:00 UTC, before dawn in Buenos Aires) with
`CRON_SECRET`, a secret of at least 32 characters. Without it, or while none is set, the address does nothing. Built in C6, it:

1. deletes games whose time to be kept has ended (D12);
2. deletes unused accounts;
3. deletes old sign-in data, which is otherwise deleted only when somebody signs in.

Each step runs by itself: one that fails is logged, the others still run, and the next day does what was left.
The log says only how many games and accounts were deleted. Later it also:

- sends queued emails and reminders before the delivery date (C15, C13);
- deletes leftover rehearsal games (see [Running unattended](#running-unattended));
- records that it ran, and checks that GitHub's daily health check ran recently (see below).
  **Real use waits for this:** if the cleanup stopped, games would stay past the date their pages show, and nobody would know.

Each step is safe to run twice, and the address works whatever calls it.
Vercel calls its Cron Jobs a legacy feature being replaced by Schedules, so the
trigger may change. Hobby runs it once a day, at some point within the chosen
hour; it can skip a day or call twice, and doesn't try again after a failure (checked 2026-12-23).

Touching the database daily also keeps the Supabase project from being paused
for inactivity, which happens after about a week on the free plan.

## Email

- **Domain** (decided 2026-12-13): the maintainer buys a domain for their
  projects, and this app uses a subdomain of it for both its web address and
  its email. Keeping the app's address on that domain from the start means a
  future change of host doesn't break installed apps or sign people out.
  Resend verifies the subdomain (SPF and DKIM); the domain gets a DMARC record.
- Everything goes through Resend: sign-in codes through Supabase Auth's SMTP,
  the rest through its API.
- The free plan allows about 100 emails a day and 3,000 a month. A game of 12
  needs roughly 40 over its life.
- **Outbox:** every email except sign-in codes goes through `outbox`. The app
  sends at most about 70 a day, keeping the rest for sign-in codes. Anything
  over waits for the next day. Each action that sends email also has limits per
  person and per game.
- **Bounces:** Resend tells the app when an address bounces. The app marks it
  and shows the organizer, so a mistyped address gets fixed instead of being
  retried. Too many bounces can get a sending account reviewed.

## Environments

| Environment | App | Database and auth | Email |
|---|---|---|---|
| Local | `next dev` | Supabase CLI in Docker | Caught locally, never sent |
| CI | Built and run in GitHub Actions | Supabase CLI in Docker | Caught locally |
| Preview (each branch) | Vercel preview | A second free Supabase project, "staging", with fake data only | Only to the maintainer |
| Production | Vercel, on the subdomain | Supabase production project | Resend from the subdomain |

Nothing unattended depends on staging. It will be paused when nobody is
developing; it is restored from the dashboard when work resumes, or recreated
from the migrations if it has expired. Local development needs Docker running
(T2).

Supabase is retiring its old `anon` and `service_role` keys (end of 2026 or
early 2027; its own pages disagree). The app uses the new secret key and
asymmetric signing keys from the start.

## Testing

- **Unit (Vitest):** parsing a pasted list, names, dates and plurals,
  permissions, device sessions.
- **Database (Vitest against local Supabase):** row-level security for every
  table and role, and the draw. Above all: no organizer or co-organizer can reach a pair or a
  clue's sender, through any table or function.
- **End to end (Playwright, phone-sized screen first):** one test per UI
  scenario, named with its scenario id as the harness requires. Emails are
  caught locally and read by the tests. They run in CI on every pull request.
- **Accessibility:** an automated check on every end-to-end page, plus a manual
  pass with a screen reader per change with UI.
- `harness.yaml` gets its tests section in the scaffold chore, roughly:
  `run: npm test` writing JUnit reports into `test-results/`, with
  `paths: [tests]`.

## Running unattended

| Concern | Plan |
|---|---|
| Dependency updates | Dependabot, grouped weekly, with a short delay after each release. Majors on their own PR |
| Tests on updates | A GitHub Actions workflow runs the tests on every pull request, Dependabot's included (T3) |
| Merging updates | Patch and minor updates merge when the gate and tests pass (D17, T4). This is a security need, not a convenience: Next.js had a critical remote-execution flaw in 2025 (CVE-2025-55182). Majors wait for the maintainer |
| Updates the bot can't do | Majors that need code changes, and failing updates: the maintainer is notified (T7) |
| Health check | A scheduled GitHub workflow calls `/api/health` each day: the app answers, the database answers, the daily job ran in the last 26 hours. GitHub emails the maintainer when it fails |
| The watchers stopping | In a public repository GitHub switches off scheduled workflows after 60 days without activity, with no warning. So the two watch each other: the daily job checks the health check's last run through GitHub's API and emails the maintainer if it is more than 3 days old. See T8 |
| Rehearsal | Monthly, a scheduled workflow plays a whole game on production, then deletes it. See T9 |
| Backups | The free plan has none. A weekly dump, encrypted with `age` to a public key whose private half only the maintainer holds, kept 7 days as a workflow artifact. A restore is practised each November. A restored backup brings back what was deleted since: run the daily cleanup right after. Games that organizers deleted by hand since then come back too, and nothing records which, so ask them |
| Idle months | The daily job keeps Supabase awake. Vercel can pause a Hobby project that goes over its limits and doesn't resume on its own, so public pages are static and bots get blocked early |
| Abuse | The app's own limits on sign-in codes, per email and per network address, and a daily budget split between new and existing accounts (see [Identity](#identity)). Supabase's own limits are raised above the app's, since every call comes from the server's one address, and no public Supabase key is distributed, so Auth can't be asked for codes around the app; the outbox's daily budget; per-person and per-game limits |
| Expiry | One list with renewal dates: the domain, the GitHub token the daily job uses, Supabase keys, and the Node.js version Vercel runs (Vercel retires old ones and Dependabot doesn't move them) |
| Shutdown | A script deletes every game and account, then the projects |

## Security and privacy

- Personal data: names, optional emails, profiles, wishes, clues. No tracking,
  no analytics cookies, no third-party scripts.
- Device secrets are random and stored only as hashes. Links are remade from a random id
  and `LINKS_KEY`, so the database alone can't rebuild one. They leave the address bar
  after use. The host's own request log does record the addresses of links, unused ones
  included (accepted with C3).
- Pages send `Referrer-Policy: same-origin`: other sites get nothing. With `no-referrer`,
  browsers send a form without its origin and Next refuses it, so forms sent before the
  page's scripts load would fail.
- Opening a link (a `GET`) never changes anything; only a deliberate tap does.
- Every write goes through a server action that checks permissions; row-level
  security checks them again.
- Inputs are validated on the server. Text people write is always shown as text,
  never as HTML.
- A short privacy notice in both languages: what is kept, who can see it
  (including admins), and when it is deleted.
- Each change touching identity, links, pairs or emails gets a security review
  (harness rule for personal data).

## Costs

| Item | Cost | Status |
|---|---|---|
| Vercel Hobby, Supabase Free, Resend Free, GitHub | $0 | Within `harness.yaml` |
| Domain | Paid by the maintainer for several projects; this app uses a subdomain | Accepted 2026-12-13 (T1) |
| AI agent for hard updates | Pay per use | Not now (T7) |

## Decisions

Decided on 2026-12-13:

- One personal link, one device. A second device needs another link from the
  organizers, or an account (D10).
- Accounts remember each device; no new code until the person signs out.
- A domain the maintainer owns, with a subdomain for this app (D8, T1).
- Admins may see everything, each look recorded; organizers never see pairs
  (revises D2).
- No email names a recipient.
- One public repository for everything, with the daily job and the health
  check watching each other (T8).
- The rehearsal runs monthly (T9).
- The app runs natively and only Supabase runs in Docker, so `local: native`
  stays (T2).
- A GitHub Actions workflow runs the type check and tests on every pull request
  and on main (T3).

Decided on 2026-12-23:

- Someone who opens "¿Borrar el juego?" before the draw and confirms after it, from another
  tab or device, deletes a drawn game without having read that nobody will be able to see who
  they give to. Accepted: the page does say that everything is deleted and can't be undone (T15).

Still open:

| # | Decision | Recommendation |
|---|---|---|
| T1 | Which domain, and the subdomain's name (ties to U1) | After the product name. `cost.mode: free` can stay, since the domain is the maintainer's, not this project's; the maintainer decides |
| T4 | Unattended merging of patch and minor updates (D17); needs a change to `docs/process.md` | Yes, once T3 exists |
| T5 | Backups | Weekly, `age`-encrypted, kept 7 days as a workflow artifact |
| T7 | An AI agent for updates the bot can't do | Not now; revisit after the first season |
| T10 | Sign-in codes for existing accounts can be used up for a day by someone who knows a few of their emails (accepted for now, 2026-12-15) | Find a fix by design, not a cap per account |
| T11 | Auth's `/verify` can be called directly, outside the app's limits (accepted for now, 2026-12-15) | Find a fix by design |
| T12 | No manual VoiceOver pass yet: the maintainer deferred it on 2026-12-22 to reach a working MVP (C1–C5) first | One pass over the MVP's screens after C5, including C1's email step, code step and sign-out dialog |
| T13 | Sending a link through a real phone's share menu hasn't been tried: nothing is deployed, and the tests use a stand-in | Try it on an iPhone and an Android phone at the first deployment, before real people use the app |
| T14 | A game's address that isn't yours answers "No encontramos esta página" with an empty page until the browser's scripts run, because Next's `notFound()` works that way. Links avoid it by redirecting to `/join`, which the proxy marks as not found | Do the same for games, in a fix of its own. At the first deployment, check that `/join` answers 404 there too |

### T8: one repository or two (decided: one)

| | One public repository | Plus a private ops repository |
|---|---|---|
| Scheduled workflows | Switched off after 60 days without activity. The daily job watches for that and emails the maintainer | Never switched off |
| Backups | Workflow artifacts in a public repository can be downloaded by anyone, so the encrypted dump is public for its 7 days. Safe while the private key is safe | Private |
| Where things live | One place, all under the harness's gate and reviews | Two repositories; the ops one is outside the harness, with its own secrets and updates |
| Cost | Free | Free (private repositories get 2,000 Actions minutes a month; this needs about 60) |

### T9: what the rehearsal is for (decided: monthly)

CI tests run against a local database and catch emails locally, so they can't
see what breaks only in production: a provider retiring keys or changing a
setting, the domain's email records breaking, an expired token, a Vercel change.
The health check only sees that things answer. The rehearsal plays a whole game
on the real thing: create, invite (to the maintainer's address), join through
a link, draw, reveal, send a clue, delete. Games start in late November, so a
rehearsal only then would leave days to fix things; monthly leaves months, for
a few emails a month.

The gate's Actions policy (`pull_request_target` blocked by default) also needs
the maintainer to allow it in the repository settings, or no pull request can
pass the gate.

## Sources

- Supabase free plan and pausing: [Supabase pricing](https://supabase.com/pricing), [free project pausing](https://supabase.com/kb/faqs/platform/free-project-pausing), [UI Bakery](https://uibakery.io/blog/supabase-pricing)
- Supabase sessions and refresh-token reuse: [Supabase sessions](https://supabase.com/docs/guides/auth/sessions)
- Supabase Auth email, anonymous sign-ins and limits: [SMTP guide](https://supabase.com/docs/guides/auth/auth-smtp), [rate limits](https://supabase.com/docs/guides/auth/rate-limits), [anonymous sign-ins](https://supabase.com/docs/guides/auth/auth-anonymous)
- Supabase API keys: [API keys](https://supabase.com/docs/guides/api/api-keys), [migrating to new keys](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys)
- Resend: [pricing](https://resend.com/pricing), [new free tier](https://resend.com/blog/new-free-tier), [sending without a domain](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain)
- Vercel: [cron usage and pricing](https://vercel.com/docs/cron-jobs/usage-and-pricing), [moving to Schedules](https://vercel.com/docs/schedules/migrate-from-cron-jobs), [fair use](https://vercel.com/docs/limits/fair-use-guidelines)
- GitHub: [disabling scheduled workflows](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows), [no warning when disabled](https://github.com/orgs/community/discussions/184653), [artifacts API](https://docs.github.com/en/rest/actions/artifacts)
- iPhone installed apps and cookies: [WWDC23: What's new in web apps](https://developer.apple.com/videos/play/wwdc2023/10120/), [OpenPWA: storage isolation](https://openpwa.net/reference/storage/home-screen-storage-isolation/)
- Next.js flaw: [CVE-2025-55182](https://nvd.nist.gov/vuln/detail/CVE-2025-55182)
- Email alternatives: [Brevo free-mail senders](https://help.brevo.com/hc/en-us/articles/16045394674066), [Cloudflare email pricing](https://developers.cloudflare.com/email-service/platform/pricing/)
