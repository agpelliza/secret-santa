# Secret Santa (Amigo invisible)

A web app for running a Secret Santa with family, friends or coworkers. Someone sets up a game
and invites people, the app draws who gives to whom, and each person sees only the person they
are buying for.

It's made for phones and written in Spanish from Argentina, where the game is called
*amigo invisible*. The docs are in English.

**Status:** in development, and not online yet. An organizer can create a game, add people and
send them their links. People can join, write a profile and wishes, and choose who they don't
want to be drawn with. The organizer runs the draw, and each person sees who they give to: a game works
from start to finish, and is then deleted on its own. The
[story map](docs/product/story-map.html) shows what is done and what is left (open it in a browser).

## How the game works

1. **Create.** The organizer signs in with a code sent to their email, then sets a name, a
   delivery date and, if they like, a budget.
2. **Invite.** They add people by name and send each one a personal link, for example by
   WhatsApp. Nobody else needs an account or an email address.
3. **Join.** Each person opens their link and confirms who they are. The link then works only on that
   device. If they lose it, the organizer can make a new one.
4. **Take part.** People can write something about themselves and add wishes, which everyone in the game
   can see. They can also mark who they don't want to be drawn with, which nobody else is shown, though a draw that can't be done gives hints. All of it is optional.
5. **Draw.** With at least 3 people, the organizer runs the draw. Everyone gives to one
   person and receives from one, and nobody gets someone they are kept apart from. If that can't be done, the
   organizer can ask people to review what they chose, or draw with only their own list of who to
   separate, and then everyone's page says so. A draw can't be undone.
6. **Reveal.** Each person opens their link and taps to see who they are giving to. The organizer gets a
   ready message to tell everyone.
7. **Forget.** The game is deleted with everything in it a year after the delivery, or after the time the organizer
   chose, from 1 month to 2 years. Its pages say when. The organizer can also delete it at any moment.

### Who does what

| Role | What they do |
|---|---|
| Organizer | Sets up the game, invites people and runs the draw. Can play too, or only organize |
| Participant | Joins with a link, and can add a profile, wishes and people to avoid |

Co-organizers, guardians who play for a child, and admins come later.

### What the app promises

- **It shows who you give to only on your own page.** The organizer's pages never show other people's. It has limits: some
  pairs can be worked out in very small games, or in a game the organizer arranges for it. An organizer could open someone's
  link, though after a new link that person's page says if it was already seen. And whoever runs the app can read its database.
- **It asks for little.** A name is enough to play. Only organizers give an email address.
- **Nothing is required** beyond joining.
- **No ads and no third-party tracking.**

- **It forgets.** Each game is deleted on the date its pages show, and nothing about it is kept. An account with no games that
  nobody used for a year goes too, with its email. A daily cleanup does it once the app is online. Something that warns when the cleanup
  stops is still missing, and must be in place before real people use the app.

## How it gets built

One maintainer decides, and AI agents do most of the building. Rules in the repository, checked
by a script called the harness, keep that safe. Each piece of new behavior goes through these steps:

```mermaid
flowchart LR
  specify["Specify<br>what it does"] --> prototype["Prototype<br>the screens"] --> design["Design<br>how to build it"]
  design --> specreview["Review<br>the plan"] --> approve{{"Maintainer<br>approves"}}
  approve --> build["Build,<br>tests first"] --> review["Review<br>the code"] --> verify["Try it<br>running"]
  verify --> learn["Record what<br>was learned"] --> merge{{"Maintainer<br>decides to merge"}}
```

- **Nothing is built before the maintainer approves the plan.** Changing an approved plan needs a new approval.
- **Behavior is written as scenarios,** such as "when Ana removes Juan, his link stops working". Each scenario has its own test.
- **The reviewers are separate agents** that didn't write the change.

The branch name sets how much of this applies:

| Branch | For | Needs |
|---|---|---|
| `<change>` | New or changed behavior | Every step above |
| `fix/<name>` | Making the app do what its specs say | A test that fails first, a review and evidence |
| `chore/<name>` | Docs, dependencies, tidying up | No change in behavior, and passing checks |
| `spike/<name>` | Experiments | Never merged |

The full rules are in [docs/process.md](docs/process.md).

## Run it on your computer

You need Node 24 and Docker running.

```bash
npm ci && npx playwright install chromium
npm run db:start
npm run db:reset
node tests/support/env.mjs
npm run dev
```

Open <http://localhost:3000>. No real email is sent: sign-in codes arrive at <http://localhost:54324>.

`npm run db:reset` erases the local database. `node tests/support/env.mjs` writes the local settings to `.env.local`.

| Command | What it does |
|---|---|
| `npm test` | Runs all the tests |
| `npm run typecheck` | Checks the types |
| `node checks/harness.mjs check` | Lists what still blocks merging the branch |
| `node checks/harness.mjs test` | Runs the tests and checks that they cover the scenarios. It erases the local database |
| `npm run db:stop` | Stops the local database |

The app is built with Next.js, React and TypeScript, with Supabase (Postgres) for data and sign-in codes.

## Where things are

| Place | What it holds |
|---|---|
| [docs/product/brief.md](docs/product/brief.md) | The problem, the people, the principles and the decisions |
| [docs/product/capabilities.md](docs/product/capabilities.md) | Everything planned, split into changes C1 to C15 |
| [docs/product/ux.md](docs/product/ux.md) | The screens and flows |
| [docs/technical-design.md](docs/technical-design.md) | How the app is built, hosted and kept private |
| [docs/process.md](docs/process.md) | The rules for making a change |
| [openspec/specs](openspec/specs) | What the app does today, scenario by scenario |
| [openspec/changes](openspec/changes) | Plans being worked on, and past ones in `archive` |
| [records](records) | Evidence, review findings and lessons from each change |
| `src`, `supabase`, `tests` | The app, its database and its tests |
