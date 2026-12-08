# Product brief

Status: **draft**. Items marked *Proposed* are defaults awaiting the maintainer's
decision; see [Open decisions](#open-decisions).

## Problem

Running a Secret Santa by hand is fiddly. Someone draws names from a hat, or one
person does the draw and therefore knows every pair. Wishlists end up scattered
across chats, and couples or housemates get drawn for each other. Remote groups
can't draw from a hat at all.

## What the app does

An organizer creates a group and invites people. Participants join, write a
wishlist, and say who they shouldn't be drawn with. The app draws pairs that
respect those exclusions. Each person sees only their own recipient and that
person's wishlist.

## Who uses it

| Role | Who | Wants to |
|---|---|---|
| Organizer | The person who sets up the exchange; usually also takes part | Get everyone in, set the rules, run the draw, chase stragglers |
| Participant | Friends, family, coworkers; any age; often on a phone, often not technical | Join quickly, say what they'd like, find out who they're buying for |

The organizer is also a participant unless they choose not to be (*Proposed*).

## Core journey (v1)

1. The organizer creates a group: a name, an optional budget and an optional
   exchange date.
2. The organizer invites people, by sharing a link or entering email addresses.
3. Participants join, then add a wishlist and their exclusions.
4. The organizer sees who has joined and who is ready, without seeing anyone's
   pair.
5. The organizer runs the draw. The app refuses a draw the exclusions make
   impossible, and says why.
6. Each participant is told their recipient and can see that person's wishlist
   until the exchange.

## Principles

- **The secret is safe.** Nobody, the organizer included, can see a pair that
  isn't theirs. This holds in the interface, the emails and the data.
- **Phone first.** It's designed for a phone and works on a desktop. It can be
  installed from the browser (a PWA), with no app store.
- **Low friction.** Joining takes under a minute and doesn't need a password.
- **Plain and warm.** It's festive in tone and clear in wording. It doesn't
  assume anyone's culture, religion or family structure.
- **Accessible.** Target WCAG 2.2 AA (*Proposed*).

## Scope

**In v1 (*Proposed*):** creating groups, inviting people, joining, wishlists,
exclusions, the draw, revealing each person's recipient, and email notifications
for invites and the draw.

**Later or never (*Proposed*):**
- Anonymous chat between a giver and their recipient
- Buying gifts or payments
- Gift links with affiliate tracking
- Repeating groups that avoid last year's pairs
- Native apps
- Multiple organizers

## Privacy and trust (*Proposed*)

- Collect the minimum: a display name and an email address. No other personal
  data.
- Pairs are visible only to the giver. The organizer can see that the draw ran,
  not who drew whom.
- Wishlists are visible to the person who drew their author. Whether everyone in
  the group can see them is an [open decision](#open-decisions).
- Groups and their data are deleted automatically some time after the exchange
  date. Participants can leave a group, and their data goes with them, until the
  draw runs.
- No tracking, analytics cookies or ads.

## Constraints

- **Cost:** free (`harness.yaml`, `cost.mode: free`). Any paid item, such as a
  domain to send email from, needs the maintainer's approval.
- **Data:** personal (`harness.yaml`). Changes that touch it get a security
  review.
- **Stack:** Next.js, Supabase, Resend and Vercel are allowed services. The
  technical design step confirms or revises the stack.
- **Timing:** no fixed date (*Proposed*; see the open decisions).

## Success looks like

- A group of 10 goes from creation to completed draw in one evening.
- Nobody asks the organizer "who do I have?" or "what does X want?".
- Nobody can find out a pair that isn't theirs.

## Open decisions

Each has a recommendation. When one is decided, record it here and remove
*Proposed* from the text above.

| # | Decision | Recommendation | Why it matters early |
|---|---|---|---|
| D1 | How people sign in: magic link, email code, passkey, or a personal link with no account | Email code (6 digits) plus a remembered device | Magic links on iOS open in the browser, not in the installed PWA. Codes work in both. |
| D2 | Can the organizer see the pairs? | No, never | It shapes the trust message, the data model and support ("I lost my recipient") |
| D3 | Can the organizer add people who have no email or phone (kids, grandparents)? | Yes, as managed participants. The organizer sees their recipient, so a managed participant is never drawn to give to the organizer | Families need it, and it weakens the secret for those people |
| D4 | Who can see a wishlist: only the giver, or the whole group? | The whole group | Simpler to explain, and helps with shared gifts |
| D5 | What happens if someone drops out after the draw? | The organizer can redraw everything, and everyone is told | Without it, one dropout breaks the event |
| D6 | Languages for v1 | English and Spanish | Copy, dates and currency formats are built in from the start |
| D7 | Target date for a first usable version | None; this season would need a very small v1 | Sets how small v1 must be |
| D8 | Email sending domain (a paid domain, or the provider's shared one if it allows other recipients) | Check during technical design | May be the only cost |
