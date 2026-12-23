## Why

The app holds names, emails, and what people wrote about themselves and each other, and today it keeps
them forever: a game can't be deleted, and neither can an account. The app shouldn't be used by real people until it can
(capability map, C6).

## What Changes

- **Every game is deleted on its own,** with everything in it, some time after its delivery date. The organizer chooses how long when
  creating or editing the game: 1, 3 or 6 months, or 1 or 2 years. It is 1 year unless they change it (D7, D12).
- **The app says when.** The date is on the game's page, in My games and on each participant's page.
  Moving the delivery date moves it.
- **The organizer can delete a game now,** from "Editar", before or after the draw. A page first says what will be
  lost. It is gone at once and can't be undone (decided 2026-12-23).
- **Links to a deleted game stop working,** and show the page of any link that doesn't work. That page now gives a
  deleted game as one more possible reason (decided 2026-12-23). Nothing is kept to tell them apart.
- **An account with no games that nobody has used for a year is deleted,** with its email (decided 2026-12-23). My account says so. Opening a personal link
  counts as using it; opening a participant's page by its own address doesn't, and that page goes on working without the account.
- **A cleanup runs every day.** It deletes the games and accounts whose time has come, and also the old sign-in data that until now
  was only deleted when somebody asked for a code.

Not in this change:
- deleting your own account by hand (C10), and an admin deleting a game (C14);
- telling people by message or email that a game was or will be deleted (C15). The page that asks says that nobody is told;
- downloading a game before it is deleted;
- the daily health check that would notice a cleanup that stopped, and the first deployment, which starts the cleanup. Both come
  before real use;
- the privacy notice, which comes with the first deployment.

## Capabilities

### New Capabilities

- `data-retention`: how long games and accounts are kept, and how they are deleted.

### Modified Capabilities

- `games`: the form that creates and edits a game asks how long to keep it, and editing leads to deleting it.
- `accounts`: a device stays signed in only while its account exists.
- `personal-links`: a device keeps its access only while the game exists, and a deleted game is one more reason for a link not to work.

## Non-functional needs

- **Security:** only the game's organizer can delete it. The daily cleanup can be started only with a secret that the host
  holds, and whoever starts it can't choose what is deleted. A security review is required (access, personal data, a new secret).
- **Privacy:** after a deletion the app's database holds nothing about the game, nor, for an account, its email in the app or in the sign-in service. Logs
  say how many were deleted, never which.
- **Accepted limit:** the host's own request log keeps addresses for a while. They hold ids that by then lead nowhere, and no
  names.
- **Accepted limit:** once there are weekly backups (T5), a deleted game stays in them, encrypted, for up to 7 days. There are none today.
- **Accepted risk:** whoever has the organizer's signed-in device can delete their games for good. They could already
  change them, and remove everyone before the draw.
- **Unattended:** a day on which the cleanup fails is made up by the next one that works. Running it twice does no harm.
- **Accessibility:** WCAG 2.2 AA. Every target is at least 44 × 44 px. Automated checks run on every new page and state.
- **Speed:** deleting a full game of 50 people answers within a second. A database test checks it.

## Cost

$0 a month. The daily run fits the host's free plan. No new services, dependencies or emails. One new secret, `CRON_SECRET`,
which the first deployment sets.

## Impact

- **New page:** the one that asks before deleting a game. **New address:** the one the host calls each day.
- **Database:** games keep how long they last and the date they are deleted; accounts keep the date they were last used.
- **Docs:** `docs/product/capabilities.md` (U5, and data retention as decided), `docs/product/ux.md` (phases, the settings and the
  dead link), `docs/technical-design.md` (scheduled work, identity, data), `docs/product/story-map.html` (C6), `README.md`.
