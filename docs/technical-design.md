# Technical design

Status: **draft**. How the whole app is built, hosted and kept running. Each
change's `design.md` points here and covers only what is specific to it. Builds
on the [brief](product/brief.md), the [UX overview](product/ux.md) and the
[capability map](product/capabilities.md). Items marked *Proposed* await the
maintainer; see [Decisions needed](#decisions-needed).

Facts about third-party services were checked on 2026-12-13, mostly from
secondary sources (listed at the end). Re-check them against each provider's own
pricing page before relying on an exact number.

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
    cron["Daily cron"]
  end
  subgraph supabase["Supabase (Free)"]
    auth["Auth<br>email codes, link sessions"]
    db[("Postgres<br>row-level security")]
  end
  resend["Resend<br>email"]
  gh["GitHub<br>code, gate, updates, health checks"]

  phone -- HTTPS --> next
  next --> auth
  next --> db
  auth -- SMTP --> resend
  next -- API --> resend
  cron --> next
  gh -. checks .-> next
```

One Next.js app does everything: pages, server-side logic, and the daily job.
Supabase holds the data and sign-in. Resend sends every email, including
Supabase's sign-in codes. There is no other server.

## Stack decisions

| Area | Decision | Why | Alternatives considered |
|---|---|---|---|
| App | Next.js (App Router), React, TypeScript, server actions for writes | Already chosen; one codebase for pages and server logic; Vercel runs it with no setup | Remix or SvelteKit: no gain worth leaving the allowed stack |
| Hosting | Vercel Hobby | Free for personal, non-commercial projects; preview deploy per branch | Cloudflare Pages: not in the allowed services |
| Data and sign-in | Supabase Free: Postgres, Auth, row-level security | Already chosen; auth with email codes and anonymous sessions built in | Firebase: not allowed, and weaker for relational data such as exclusions |
| Email | Resend, also as Supabase Auth's SMTP | Already chosen; Supabase's built-in email is for testing only (2 per hour, team members only) | Brevo: not in the allowed services |
| Region | Supabase in São Paulo (`sa-east-1`); Vercel functions in São Paulo (`gru1`) | Closest to Argentina; the data stays in one region | US regions: slower for every request |
| Languages | `next-intl`, messages in `es-AR` (default) and `en` | Plurals, dates and currency by locale; works with the App Router | Hand-rolled: plurals and formats get fiddly fast |
| Install | Web app manifest and a minimal service worker that caches only the app shell and an offline page | Installable on iPhone and Android; never stores anyone's data offline | Offline-first: not needed, and caching personal data adds risk |
| Email content | Plain templates in the codebase, one per email and language | Fewer dependencies to keep updated | React Email: nicer to write, one more thing to maintain |
| Tests | Vitest (unit and database), Playwright (end to end), both writing JUnit for `harness test` | Already chosen | — |

The rule throughout: **fewer dependencies**. Each one is something to update
for years with nobody watching.

## Identity: accounts and personal links

Both ways in end as a Supabase Auth session in a cookie, so the database can
check every request the same way.

- **Accounts:** Supabase email OTP. The app shows a 6-digit code field, not a
  magic link (D1: links on iPhone open in the browser, not the installed app).
- **Personal links:** each link carries a random token (128 bits, stored only as
  a hash). Opening it for the first time:
  1. the server checks the token and that the link hasn't been claimed;
  2. it creates a Supabase **anonymous user** and ties the participant to it;
  3. the session goes into a long-lived, `HttpOnly`, same-site cookie, and the
     token is removed from the address bar.

  From then on, the participant is that anonymous user. Another device has no
  session, so it sees "already opened" (D10). A new link clears the tie, so the
  next device to open it claims it.
- **Moving to an account** (D13): Supabase can turn an anonymous user into a
  permanent one by adding and verifying an email. The participant keeps the same
  user, so they keep their game.
- **Installing on iPhone:** Safari copies cookies into a newly installed app
  (iOS 17.2 and later), but not `localStorage` or other storage. That is why the
  session must live in a cookie. With that, a person who installs after opening
  their link stays in. This settles the risk raised in the prototype, as long as
  nothing important is kept outside cookies.
- **Risk for C3, links opened inside other apps:** links shared on WhatsApp or
  Instagram may open in that app's built-in browser, whose cookies are separate.
  The first open would claim the link there, and opening it later in the real
  browser would say "already opened". C3's specs have to choose a way out; see
  T6.

## Data

The main tables, in outline. Every table that belongs to a game has `game_id`
and is deleted with it.

| Table | Holds | Notes |
|---|---|---|
| `games` | Name, delivery date, budget range, language, retention, phase | |
| `members` | A person in a game: name, optional email, role (organizer, co-organizer, participant), guardian, Supabase user id once joined | Dependents are members with a guardian and no user |
| `links` | Token hash, version, claimed user, state, "new link asked for" | One current link per member |
| `profiles` | Free text and wishes per member | Wishes as rows or a small JSON list; decided in C4 |
| `account_profiles` | The profile an account carries to new games (D20) | Not tied to a game; deleted with the account |
| `exclusions` | Pairs of members, stored once | Guardian and dependent pairs are implied, not stored |
| `pairs` | Giver and recipient members | The secret. See below |
| `clues` | Giver, recipient, text, time | |
| `email_log` | What was sent to whom and when, without content | For limits and debugging; deleted with the game |

### Keeping pairs secret

- `pairs` has row-level security with **no read policy** for any user. The only
  way in is a database function that returns the caller's own recipient, and
  their dependents' recipients if they are a guardian.
- Organizer pages never query pairs, so even a bug in a page can't show one.
  Database tests check that every role except the giver gets nothing.
- Emails that mention a recipient go only to the giver (or their guardian).
- **What this doesn't cover:** anyone with direct access to the database, which
  in practice means the maintainer, could read the pairs. Encrypting them with a
  key the server holds would only move the problem. v1 accepts this, and the
  privacy notice will say so plainly.

### The draw

- Runs on the server, in one database transaction, so two organizers pressing
  "Sortear" at once can't create two draws.
- Algorithm: shuffle randomly and retry until every exclusion holds (fair, and
  fast for small groups). After a few hundred failed tries, fall back to an
  exact search, which either finds a valid draw or proves there is none (as the
  prototype does). This also works for partial redraws after a dropout.
- Property tests run the draw thousands of times on random groups and check that
  everyone gives once, receives once, never to themselves, and never across an
  exclusion.

## Scheduled work

One Vercel cron a day (Hobby allows daily runs) calls a protected route that:

1. deletes games whose retention period has ended (D12);
2. sends reminders before the delivery date;
3. moves games past their delivery date to "delivered";
4. records that it ran, for the health check.

Because it touches the database every day, it also keeps the Supabase project
from being paused for inactivity, which happens after about a week on the free
plan.

## Email

- Everything goes through Resend: sign-in codes via SMTP, the rest via its API.
- The free plan allows about 100 emails a day and 3,000 a month. A game of 12
  needs roughly 40 over its life, so that is plenty for family use. But anyone
  who could trigger emails in bulk could also use up the day's quota for
  everyone, so every email-sending action has a limit per person, per game and
  per day.
- **Resend only delivers to other people from a verified domain.** Without one,
  it only sends to the account owner. So a domain is required (D8, T1).

## Environments

| Environment | App | Database and auth | Email |
|---|---|---|---|
| Local | `next dev` | Supabase CLI in Docker | Caught locally, never sent |
| Preview (each branch) | Vercel preview | A second free Supabase project, "staging", with fake data only | Resend, to the maintainer only |
| Production | Vercel | Supabase production project | Resend from the domain |

The free plan allows two active projects, which is exactly this. Local
development needs Docker running (T2).

## Testing

- **Unit (Vitest):** draw, parsing a pasted list, dates and plurals,
  permissions.
- **Database (Vitest against local Supabase):** row-level security for every
  table and role. Above all: nobody but the giver can read a pair.
- **End to end (Playwright, phone-sized screen first):** one test per UI
  scenario, named with its scenario id as the harness requires. Emails are
  caught locally and read by the tests.
- **Accessibility:** an automated check on every end-to-end page, plus a manual
  pass with a screen reader per change with UI.
- `harness.yaml` gets its tests section in the scaffold chore, roughly:
  `run: npm test` writing JUnit reports into `test-results/`, with
  `paths: [tests]`.

## Running unattended

Starting points from the brief, made concrete. Some need the maintainer (see
[Decisions needed](#decisions-needed)).

| Concern | Plan |
|---|---|
| Dependency updates | Dependabot (part of GitHub), grouped weekly, with a short delay after each release. Majors on their own PR |
| Tests on updates | A GitHub Actions workflow runs the tests on every pull request, Dependabot's included (T3). Today only the gate runs in CI |
| Merging updates | Patch and minor updates merge when the gate and tests pass, if D17 is accepted. Majors wait for the maintainer |
| Updates the bot can't do | Majors that need code changes, and failing updates: the maintainer is notified. An AI agent could take these, but it isn't free (T7) |
| Health checks | A scheduled GitHub workflow calls `/api/health` each day. It checks the app answers, the database answers, and the daily job ran in the last 26 hours. GitHub emails the maintainer when the workflow fails |
| The automation stopping | GitHub disables scheduled workflows in public repositories after 60 days without activity. Dependabot merges usually keep it active. The health check also fails loudly if the daily job stops |
| Idle months | The daily job keeps Supabase awake. Vercel doesn't sleep |
| Yearly rehearsal | Each November, a scheduled workflow runs the end-to-end suite against staging, so problems show up before the season |
| Backups | The free plan has none. Weekly encrypted database dump, kept 7 days, as a GitHub Actions artifact (T5). Artifacts in a public repository can be downloaded by anyone signed in to GitHub, hence the encryption |
| Abuse | Supabase's limits on sign-in codes, plus the app's own per-game limits on invitations and reminders |
| Expiry | The domain renews yearly (NIC Argentina gives 45 days of grace). Keys and tokens are listed in one place with their renewal dates |
| Shutdown | A script deletes every game and account, then the projects |

## Security and privacy

- Personal data: names, optional emails, profiles, wishes, clues. No tracking,
  no analytics cookies, no third-party scripts.
- Personal link tokens are random, stored only as hashes, and removed from the
  address bar after use. Pages send `Referrer-Policy: no-referrer`.
- Every write goes through a server action that checks permissions. Row-level
  security checks them again in the database.
- Inputs are validated on the server. Text people write is always shown as text,
  never as HTML.
- A short privacy notice in both languages: what is kept, who can see it, when
  it is deleted, and the database-access caveat above.
- Each change touching identity, links, pairs or emails gets a security review
  (harness rule for personal data).

## Costs

| Item | Cost | Status |
|---|---|---|
| Vercel Hobby, Supabase Free, Resend Free, GitHub | $0 | Within `harness.yaml` |
| Domain for sending email, e.g. a `.com.ar` from NIC Argentina | About ARS 8.500 a year (secondary sources; check nic.ar). Needs a CUIT or CUIL | **Needs approval** (T1) |
| AI agent for hard updates | Pay per use | Optional (T7) |

## Decisions needed

| # | Decision | Recommendation |
|---|---|---|
| T1 | Buy a domain (D8). It is the only way to send email to people. Its name ties to the product name (U1) | Buy a `.com.ar` once the name is chosen, and raise the cost limit in `harness.yaml` to cover it |
| T2 | Local Supabase runs in Docker, while `harness.yaml` says `local: native` | Keep the app native and run only Supabase in Docker. Change `local` if the harness counts that as compose |
| T3 | Add a GitHub Actions workflow that runs the tests on pull requests (a CI change) | Yes; unattended updates depend on it |
| T4 | Unattended merging of patch and minor updates (D17); needs a change to `docs/process.md` | Yes, once T3 exists |
| T5 | Backups | Weekly encrypted dump, kept 7 days |
| T6 | Links opened in another app's built-in browser (C3) | Spot built-in browsers and ask the person to open the link in their real browser before claiming it; the existing "ask for a new link" covers anyone caught out. Decide in C3's specs |
| T7 | An AI agent for updates the bot can't do | Not now; revisit after the first season |

The gate's Actions policy (`pull_request_target` blocked by default) also needs
the maintainer to allow it in the repository settings, or no pull request can
pass the gate.

## Sources

- Supabase free plan, pausing, backups: [UI Bakery](https://uibakery.io/blog/supabase-pricing), [Free Cloud Zone](https://freecloudzone.com/articles/supabase-free-tier-limits-2026/)
- Supabase Auth email and rate limits: [Supabase SMTP guide](https://supabase.com/docs/guides/auth/auth-smtp), [Supabase rate limits](https://supabase.com/docs/guides/auth/rate-limits), [production checklist](https://supabase.com/docs/guides/deployment/going-into-prod)
- Resend free plan and domain rule: [Resend: new free tier](https://resend.com/blog/new-free-tier), [Resend free tier explained](https://automationatlas.io/answers/resend-free-tier-explained-2026/)
- Vercel Hobby limits: [DEV: is Vercel free?](https://dev.to/abhijais1/is-vercel-free-what-the-hobby-plan-covers-in-2026-2ke), [Vercel cron limits](https://encore.dev/articles/vercel-cron-jobs)
- iPhone installed apps and cookies: [WWDC23: What's new in web apps](https://developer.apple.com/videos/play/wwdc2023/10120/), [OpenPWA: storage isolation](https://openpwa.net/reference/storage/home-screen-storage-isolation/)
- `.com.ar` price: [Tiendanube](https://www.tiendanube.com/blog/como-registrar-dominio-com-ar-en-nic/), [Hubert](https://hubert.com.ar/guias/como-registrar-un-dominio-com-ar)
