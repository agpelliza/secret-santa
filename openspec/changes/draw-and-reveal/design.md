## Context

See proposal.md for why. C1 to C4 left the patterns this change follows:
- the organizer reads and writes as the role `app` under row-level security, inside `changing`, which
  locks the game's row;
- profiles and choices are closed to `app`. Only security-definer functions reach them, with one proof:
  a device's hash, or the organizer's account;
- `useFormAction` and `orFailed` handle failures, and log only a step, an error's code and its message.

C4 left the rule for the draw: two people are kept apart if it counts for either, and for each it is their
row in `choices`, whatever its link, or else whether the two are suggested. It also left everything
open after the draw, since there was none.

`docs/technical-design.md` puts the pairs in a schema of their own, `secret`, and the draw in a
transaction that locks the game. This change follows both. It differs in two things: the draw runs in the database, not
in TypeScript, and how the app says that it can't be done.

Nothing is deployed.

## Goals / Non-Goals

**Goals:**
- The server's own role can read neither the pairs nor who is kept apart, so no page can show them by mistake.
- A draw is all or nothing, happens once, and nothing it depends on can change under it.
- The app names the same people for the same game, whoever looks and however often.

**Non-Goals:**
- Drawing again or changing part of a draw (C11). The tables don't prepare for it.
- Guardians (C7), clues (C8), and an admin's access with its record (C14).

## Decisions

### The draw runs in the database

`app.draw(game, account, own)` does everything: it locks the game, checks, reads who is kept apart, draws, stores
the pairs and marks the game as drawn. It answers one word and, when it can't be done, the ids to name.

*Alternative:* the draw in TypeScript, as planned. The server would have to read everybody's private
choices and write the pairs, which C4 closed to it, and a mistake or a log could then show them.

### The tables

| Where | What | `app` may |
|---|---|---|
| `app.games` gains `drawn_at`, `own_list`, `stuck` and `named` | When it was drawn, whether with the organizer's own list, whether an ordinary draw was tried and couldn't be done, and how many people were named the one time that names were given, if they were | read |
| `app.members` gains `left_out` | Whether the person was among those named, that one time | read |
| `secret.pairs` | `game_id`, `giver_id` (key), `recipient_id` (unique) | nothing, nor use the schema |
| `secret.seen` | `member_id` and `link_id` (key): that who the person gives to was seen with that link | nothing |

- Both people of a pair point at `members` through `(game_id, id)`, as in `choices`, so a pair can't cross
  games. The keys make each person give once and receive once, and a check refuses giving to oneself.
- Everything is deleted with the person and the game.
- `seen` keeps no time and no device. It holds one row per link, and no foreign key to `links`, since a replaced
  link is deleted. The organizer has no link, so nothing is kept about them.

### How it draws

People are numbered in the list's order, and a square of yes and no says who may give to whom.

1. **Can it be done?** Each giver in turn gets a recipient, moving earlier ones when needed (augmenting
   paths, a standard exact method). If everyone gets one, it can.
2. **If it can't,** the people named are those that some best attempt leaves out, where a best attempt is one that gives someone to as many
   people as possible. The same method finds them: when a giver can't be placed, they are that giver and
   everyone reached while trying. This group doesn't depend on the order. Before naming them, it does the same with
   the organizer's part alone: first every suggestion, and then, if they aren't enough, with what the organizer marked. If one of these is already impossible, it
   names that group instead, and answers which it was. "Every suggestion" includes those that both people removed; leaving them out would say that they did.
   Otherwise the names are stored the first time, and later answers give the stored ones, without an organizer who no longer plays.
   With the own list, only the list is looked at: the names are given each time, and never stored.
3. **If it can,** it shuffles everyone up to 300 times and takes the first shuffle that breaks nothing. That makes every valid
   result equally likely.
4. **If no shuffle works,** which happens with large games and many people kept apart, it uses the exact method with
   givers and recipients in random order. Every valid result is still possible, though not equally likely.

Chance comes from `gen_random_uuid()`, which uses Postgres's cryptographic source.

Tried on local Postgres on 2026-12-23, in transactions that were rolled back:
- the named people matched an exhaustive search in 600 random groups of 3 to 5 people, more than half of them
  impossible;
- in 9,000 draws of 4 people, each of the 9 results came up between 935 and 1,053 times; with two people
  kept apart, each of the 4 that remain came up between 2,239 and 2,276 times;
- a draw for 50 people took 5 to 18 ms, the exact method included, and broke no exclusion. Naming 30 of 50
  took 5 ms;
- a second draw changes nothing, and another account gets nothing;
- in 3,600 tries over random games, repeated with the suggestions checked first, an answer given by the organizer's part alone never changed with what the others
  chose. 1,600 of them had an invented person kept apart from everyone, with which, before that step, the spec review had
  read other people's choices without drawing;
- with three invented people whose links the organizer opened, the way the second review read them, only the first answer depended on the others'
  choices. In 2,000 more tries with random suggestions and choices, made after the first, none did. These tries compared what the answers
  contain. The third review showed that whether a try fails can itself be aimed at two people, in 24 of 24 cases, which no wording changes.

*Alternative:* name people each time. An organizer with invented people could then ask about one pair after another without ever risking a
draw. With names given once, each question risks a draw that ends the game. Kept names are there for an honest organizer on another day.

*Alternative:* allow only a few failed tries. It limits how many pairs can be asked about, but an honest organizer who waits for people
to review runs out too (the maintainer's decision, 2026-12-23).

*Alternative:* with the own list, check first whether the ordinary draw can be done and refuse if so. That
answer would come without a draw, so the organizer could ask it as often as they liked.

*Alternative:* name the smallest group that can't be placed. With 6 people of 10 kept apart, any 5 of them are such a
group, so one would be left out for no reason.

*Alternative:* name only people who have nobody at all. In the most common case, two people kept apart in a
game of 3, there is no such person, and the organizer would have nobody to ask.

### The functions

| Function | Answers |
|---|---|
| `app.draw(game, account, own)` | `drawn`, `already`, `few`, `untried` (only with the own list), `short` with the ids to name and whether the suggestions, or they and the organizer's own marks, are enough, or `still` with the ids named the first time and how many they were; null if the account doesn't organize the game |
| `app.reveal(member, device, account)` | The recipient's id and name, and records that this link saw it; or null |

- `draw` with the own list needs `stuck`, and otherwise answers `untried`. It never looks at what each person chose, so its
  answer can't tell anything about it. `stuck` is never cleared: clearing it when somebody saves would say that they did.
- `reveal` uses C4's internal check of who the asker is. It is `volatile` and runs only from an action, never
  while a page loads.
- `participant_game` also returns whether the game is drawn and with how many earlier links it was seen: the rows in
  `seen` with another link. It returns whether the draw was made with the own list too, but not the list. That a try failed before can be told from it, and only from it:
  after an ordinary draw nothing returned says so.
- `findGame` reads the new columns. Names stored are of no use to anyone else, and `participant_game` doesn't return them.
- Internal functions live in `secret`, which `app` can't use. Execute is revoked from `public` on all.

### What closes

`changing` answers `drawn` for adding, removing, suggesting and taking back, once it holds the lock and finds
the game drawn. `editGame` compares "plays" in the same place, but only if the form offered it: browsers send nothing for an
unticked box, so a form that shows the box also sends a hidden field that says so. Without that field, "plays" stays as it is. `save_choice` gains the answer `drawn`, after its own
lock. `draw` takes the same lock, so each of these comes wholly before or wholly after it.

As the second check, the policies refuse `app` to add or delete people and suggestions of a drawn game, and
a trigger refuses to change `plays`.

Each action then opens the participant's page or the game's page with a fixed word, `?closed`, as `?saved` does, also from the suggestions opened with `?from=draw`. Opening the page to add people, a choice or
the suggestions does the same. The draw's own two pages open the game's page with no word.

### Pages and actions

| Page | What |
|---|---|
| `/games/[id]/draw` | "¿Sorteamos?", and the answer when it can't be done |
| `/games/[id]/draw/own` | "Sortear con tu lista" |
| `/games/[id]/suggestions?from=draw` | "A quiénes separar", whose way back leads to the page above |

- The answer that it can't be done is a form's state, never in the address, and is gone when the page is
  loaded again. Neither page says anything on opening about whether a draw is possible; when `stuck`, the page that asks says that the last try couldn't be done, shows the
  stored names and leads to the other.
- After drawing, the action opens `/games/[id]?drawn`. `already` and `few` open `/games/[id]`, and `untried` opens `/games/[id]/draw`.
- **The reveal is a form,** with the same component on both pages. Its state holds the name, so it works before the scripts load,
  no address holds it, and loading the page again hides it. Before the scripts load, the page shown is the answer to the form, so the
  browser may send it again on loading it again; the spec allows it. The component is keyed so that coming back from
  another page starts hidden too. Hiding clears the state. "Ver su perfil" leads to the person's page, whose address everyone can open for everyone.
- The proof follows the address, as in C4: `/play/…` passes the device, `/games/…` the account.
- `/play/…` and `/games/…` already get `no-store`.
- **Handing a message over** moves out of the people's list to `src/components`, and the three messages use it.
- Focus goes to the name after revealing, back to the button after hiding, and to the notice's heading area after a refusal, as other forms do.

### Text and components

New strings go in `messages/es-AR.json` under `draw`, and one in `choice`, `game` and `gameForm`. Names are
joined with C4's function, extended to more than two. The components are those in prototype.md. No new
dependencies.

### Tests

- **Database tests** draw thousands of random small games: everyone gives once and receives once, nobody to
  themselves nor across an exclusion, and the named people match an exhaustive search. They also cover grants on `secret`,
  a game of 50 with many people kept apart, drawn and refused within a second,
  each function for each kind of device and account, 5 draws at once, a draw at the same moment as a removal, a suggestion,
  a choice and stopping playing, and the closed game with the app's checks taken away.
- **Fairness** uses enough draws that a fair one fails less than once in a million runs.
- **End to end:** one test per scenario a person can see. "Many times over" is tested in the database.
- **"Looks and is sent the same":** as in C4, the raw answers are compared, after showing that the giver does see it.
- **Failures:** the functions' execute grant is taken from `app` and given back exactly. These files run alone.
- **Red proof:** main has no draw. Tests that something isn't shown first show it where it should be.
- **Access checks:** each is broken on purpose once, to see its test fail.

### Reviews

At most two rounds of code review, with the security reviewer in both, as agreed for C2.

## Verification

Run the built app against local Supabase and check by hand, at phone size, with a browser for each person:
- as Ana, draw a game of 4 in which Juan and Vale are kept apart and Pedro hasn't joined; as each of the four, see who they give to,
  hide it, load the page again; the four results fit together;
- as Pedro, join after the draw and see his;
- look at every page and every raw answer as Ana for any sign of anyone else's;
- make a new link for Juan: his page says it was seen, and the old phone stops working;
- in a game of 3 with two people kept apart, see who is named, send the message, unmark, and draw;
- make a draw impossible as Ana, with an invented person kept apart from everyone: the names don't change with what Juan marks;
- in another, decide alone, with a pair in the list; see that both Ana's and Juan's pages say it, and that Juan's doesn't show the pair;
- try each closed change from a page that was open before the draw;
- each form once with `npm run dev` too, since C3 had a fault only there.

The main screens are compared with the prototype at phone and desktop sizes. The manual VoiceOver pass over the MVP (T12) is
its own piece of work, after this.

## Risks / Trade-offs

- **Names hint at choices,** above all in small games: → decided by the maintainer. Players are told where they
  choose, and the page says that the cause may be someone else's choice.
- **The organizer can try draws to learn about choices:** → accepted by the maintainer. A failed try, in a game arranged with invented
  people, tells whether two others are kept apart, and they can go on to another two. What limits it: a wrong guess draws for good, names are given once, a draw blocked by the
  organizer's own part says nothing, and the pages never say beforehand whether it can be done. Players are told where they choose.
- **Pairs can be worked out,** in small games, with many people kept apart, or in any game that the organizer arranges for it: → accepted by the maintainer. No page shows
  a pair to anyone but the giver, and the page that asks says it for 3 people. *Alternative:* a higher minimum. It leaves out small families, and invented people get around it.
- **An honest organizer isn't told who is left out after people review:** → they can send the message to the whole group again, or decide
  alone. Trying again is free, and draws as soon as it can.
- **An organizer can force their own list,** by making the ordinary draw impossible first: → every player's page says that their
  list was used. It is their game, and they can already invent people in it.
- **The line on every player's page says that an ordinary draw failed before,** so in a small game someone who marked nobody can work out that others did: →
  accepted, as part of telling them. The page where they choose says that everyone will see it.
- **A list can leave a single result,** so the organizer knows every pair: → accepted, and players are told that the list was used.
  *Alternative:* refuse a list that leaves too few results. An honest list in a small game does that too, and with 3 people any draw does.
- **A draw by mistake can't be undone:** → the page says so before, in bold, and the tap is on a second page.
- **Someone leaves after the draw:** → C11. Until then their giver has no one, and the organizer can only make a new game.
- **The organizer opens someone's link to see who they give to:** → it leaves a sign: the
  link says it was used, their page stops working, or the page says with how many earlier links it was seen. The number is for someone
  who lost a phone after looking: two links, when they used one. Someone who never opens their link, or doesn't notice, won't find out.
- **"Seen" may be the person themselves:** → the page says "si no fuiste vos".
- **A result that isn't evenly likely,** in step 4: → only when 300 shuffles fail, and every valid result can still
  come up.

## Migration Plan

Local only: `supabase db reset` applies the migration in tests and CI. Rolling back is reverting the change, since
no deployed data exists.

## Open Questions

None.
