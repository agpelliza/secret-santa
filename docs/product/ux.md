# UX overview

Status: **draft**. This is the high-level shape of the app: what's in it, how
people move around, and how it should feel. Screen details come later, at the
spec level. Builds on the [product brief](brief.md). Items marked *Proposed*
await the maintainer's decision; see [Open questions](#open-questions).

See it: [wireframes](wireframes.html) show the key screens side by side, and the
[clickable prototype](prototype.html) lets you walk the flows as different people.
Open either file in a browser. Both are throwaway: where they differ from this
document, this document wins.

## Experience rules

1. **There's always a next step.** Every game screen shows the game's phase and
   the one thing this person should do now, such as "Tocá para ver a quién le regalás".
2. **One main action per screen.** Secondary actions sit behind a menu or a
   second button.
3. **The secret is designed in.** Your recipient is hidden until you choose to
   reveal it, and you can hide it again. This matters on a shared or borrowed
   phone. The organizer's screens never have a space where a pair could appear.
4. **The same game for everyone.** Someone with a personal link and someone with
   an account see the same screens. The only differences are the parts a link
   can't technically offer.
5. **It speaks Argentine Spanish.** The copy uses *vos* ("Tenés", "Mirá",
   "Sumate"), short sentences and no jargon. English is a full translation, not
   a fallback.
6. **Phone first.** Everything works with one thumb on a small screen. A large
   screen gets the same structure with more room, not a different app.

## Entry points

| Entry | Who | Lands on |
|---|---|---|
| Public home page | Anyone | What it is, and "Crear un juego". Also the sign-in. |
| Personal link | A participant | Their game, directly. The first time, they confirm their name. Picking a language comes with C12. |
| Invite email | A participant | The same as the personal link, plus an offer to make an account. |
| Sign in (email, then code) | Anyone with an account | My games |
| Installed app (PWA) | Anyone who installed it | My games, or their game if they only use a link |

The app offers installation after the person has done something useful, such
as joining or seeing their recipient, not on first visit (*Proposed*).

## Map

```
Public
├── Home: what it is, create a game, sign in
├── Sign in: email → code
└── Personal link: "¿Sos Ana?" → the game

Signed in
├── My games: active and past, grouped by role
├── Create a game: a short guided setup
├── Profile: name, email, language, delete account
└── Admin: platform tools, desktop-friendly, defined later

A game (the same place for every role; content depends on role and phase)
├── Home: phase, next step, key dates, budget
├── People: who's in; tap someone to see their profile (organizers also manage
│   people and links here)
├── Profile: mine, a free-text "about me" plus optional wishes
├── My recipient: hidden until revealed (after the draw)
├── Clues: sent and received (after the draw)
└── Settings: organizers only. Name, dates, budget, retention, co-organizers,
    draw, dropouts
```

### Navigation

- **Inside a game:** a bottom tab bar on phones, and a side bar on large screens.
  It has four tabs: Inicio, Personas, Perfil and Pistas. Until the draw and the clues exist
  there is little to switch between, so for now the game's page holds the people and leads to
  "Tu perfil" and the rest (C4). The recipient lives on
  Inicio after the draw, so it's one tap away. Organizers reach Settings from the
  game header.
- **Between games:** a back arrow to My games. People who only use links have no
  My games; their link is their app.
- **Guardians:** a switch in the game header ("Jugando como: Ana | Tomás") changes
  whose profile, recipient and clues are shown.

## Game phases

The phase drives what everyone sees. The tabs stay the same; their content and
the main action change.

| Phase | Starts when | Organizers' main action | Participants' main action |
|---|---|---|---|
| Setup | The game is created | Add people and send their links | (Not invited yet) |
| Open | The first link is sent | Chase people who haven't joined, then run the draw | Join. Optionally write a profile, add wishes, set exclusions |
| Drawn | The draw runs | Handle dropouts, extend the date if needed | Reveal your recipient, read their profile and wishes, send clues |
| Delivered | The delivery date passes | Nothing; the game can be reopened by extending the date | Nothing; optionally say "thanks" (*Proposed*) |
| Deleted | The time to keep it ends, or the organizer deletes it (C6) | Gone from My games | Their link says it doesn't work |

## Key flows

These are outlines, not screens. The specs turn each one into scenarios.

1. **Create a game (organizer).** One form: the game's name, the organizer's, the
   delivery date and an optional budget range. It opens the game's page. From there
   they add people, as names, one at a time or by pasting a list split by commas or
   lines (the app shows who it understood before adding anyone). Later changes add to
   it: dependents and their guardians (C7), and emails (C15).
   **Send the links.** Each person's row has "Mandar link", which opens the phone's
   share menu or copies a ready message, and says whether they have joined. A person's
   options hold a new link, when the old one was used by someone else or lost, and
   removing them.
2. **Join by link (participant).** One tap from the link, confirm their name,
   and they're in: they see the game and who is in it. The link then works only on that
   device; anywhere else it says so and names the organizer, who can send a new one.
   Later, Home suggests a short profile, which is optional (C4), and the app offers an
   account once, without blocking (C10).
   **Say what you like, and who to avoid** (C4). From their page, or the organizer's, everyone
   who plays can write a text about themselves, add wishes, and read the others' by tapping a
   name. The organizer may suggest who to separate ("A quiénes separar"). Each person then has
   the last word in private ("Con quién no querés que te toque"), where the suggestions about
   them come marked.
3. **Join by account.** Enter email, then enter the code, and the person is in
   My games with the invite waiting.
4. **The draw (organizer).** The game's page shows how many people have joined, and "Sortear"
   once at least 3 play. It opens "¿Sorteamos?", which says what will happen and that it can't be
   undone. If it can't be done, the page says who could be left with nobody (the first time), offers a
   message asking people to review what they chose, and leads to "Sortear con mi lista", which counts only
   what the organizer put in "A quiénes separar". After the draw, the game's page holds
   their own reveal and "Avisarles a todos", a ready message for the group.
5. **The reveal (whoever plays).** The page has a card with "Ver a quién le regalás". Tapping it
   shows the name and a link to their profile and wishes. "Ocultar" hides it again, and
   the page always opens with it hidden.
6. **Dropouts (organizer).** Settings, then "Alguien no puede seguir". The app
   follows the flow in the brief: replacements, then who has already bought a
   gift, then a full or partial redraw.

## Notifications

Email carries the moments that matter: invites, sign-in codes, the draw, a
change to your recipient, a new clue, and a reminder before the delivery date.
Inside the app, Home always reflects the latest state, so nobody depends on an
email. Phone push notifications are an open question (U3).

## Look and feel

- **Warm and festive, not tied to winter or religion.** In Argentina, December is
  summer, so there's no snow-only imagery. The motifs are gifts, wrapping,
  ribbons, confetti and surprise.
- **Friendly and solid.** Large type, generous touch targets, rounded shapes and
  a small palette with one strong accent colour. Illustrations are for moments
  such as the draw and the reveal, not decoration on every screen.
- **Calm by default, playful at the moments.** The draw and the reveal get a
  small celebration, and a person can turn motion off. Everything else stays
  quiet.
- **Light and dark** follow the device setting (*Proposed*).
- The palette, typography and components are defined in the technical design
  and the first prototype, using existing components before adding new ones.

## Accessibility

Meet WCAG 2.2 AA:
- Colour is never the only signal.
- Touch targets are at least 44 × 44 px.
- Everything works with a screen reader, keyboard and text zoom.
- Motion respects the device's reduced-motion setting.
- The reveal is announced to screen readers only when the person asks for it.

## Open questions

| # | Question | Recommendation |
|---|---|---|
| U1 | The product's name. In Argentina the game is called *amigo invisible*, not Secret Santa. | Decided (2026-12-14, C1): **Amigo invisible**, the working name. The repository name stays. |
| U2 | Does an organizer who isn't taking part see the same game screens, minus the recipient? | Decided (2026-12-22, C2): yes, chosen when creating the game. The tabs stay the same, and Home shows their organizer tasks. |
| U3 | Phone push notifications? On iPhone they only work once the app is installed. | Not in v1; email covers it. Revisit after real use. |
| U4 | A "thanks" message after delivery, from a recipient to their anonymous giver? | Later, not v1. |
| U5 | When is a game archived, and is Archived a separate phase from Delivered? | Decided (2026-12-23, C6): there is no Archived phase. A delivered game stays as it is until the time to keep it ends. |
| U6 | What goes in a wishlist item? | Decided (2026-12-22, C4): a title and one optional detail, for a price, a link or a note. Web addresses in it are links. |

## Questions for the specs

These came up while drawing the screens and building the prototype. The last
column is what the prototype does today, so it can be tried; it isn't a decision.

| # | Question | In the prototype |
|---|---|---|
| S1 | Does the draw need everyone to have joined? | No. It warns, and they see their recipient when they open their link. |
| S2 | When exclusions make a draw impossible, what may the organizer learn about them? | Who could be left with nobody, not who excluded whom, and only the first time in a game. The organizer sends them, or everyone, a ready message to review what they chose; or draws with only their own list, and every player's page says so (decided 2026-12-23). |
| S3 | How do people with no email hear about the draw, a clue or a change? | The organizer is asked to message them; for the draw, with one ready message for the group. After a dropout it names everyone with no email, affected or not, because naming only the affected would reveal a pair. |
| S4 | In a partial redraw, may the organizer know who is affected by the dropout? | No. The app includes them without saying who, because it would reveal a pair. |
| S5 | What happens to clues already sent when someone's recipient changes? | The old recipient keeps them; the new one starts with none. |
| S6 | Can someone whose link has no email attached make an account with any email? | Yes. D13 only covers people whose email the game already has. |
| S7 | What does asking for a new link send, and to whom? | An email and a notice on Home for the organizer, who sends the new link. Decided (2026-12-22, C3): nothing in the app for now; the person writes to the organizer. |
| S8 | Can a recipient reply to a clue? | No. |
| S9 | What happens to a dependent whose guardian leaves? | Not handled: a guardian can't be dropped. |
| S10 | What if the organizer leaves after the draw? | Not handled: the organizer can't be dropped. |
| S11 | When someone with a personal link makes an account (D13), does that game's profile become their account profile? | Decided: yes, if the account has no profile yet. Not shown in the prototype. |
