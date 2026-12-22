## Applicability

Applicable

## How to view

Open `prototype/index.html` in a browser. The panel on the left lists every screen and
state. The phone also works on its own: start at "Nadie recibió su link", send a link, open
a person's options, make a new link and remove someone. "¿Sos Juan?" also works from its
buttons. Choose "Computadora" for the large-screen layout, where sending copies the message.

## Coverage

| Scenario id | Where shown |
|---|---|
| games/the-game-s-page#fewer-than-three-people | Sin nadie más, with "Juega 1 persona" |
| games/the-game-s-page#enough-people | Ya entraron todas |
| games/the-game-s-page#reopen-a-game | Not a screen: any game's page |
| games/the-game-s-page#where-each-link-stands | Un link en cada estado |
| games/the-game-s-page#nobody-or-everybody-has-joined | Nadie recibió su link; Ya entraron todas |
| games/the-game-s-page#only-the-organizer | Sin nadie más |
| games/only-the-organizer-can-open-a-game#someone-else-s-game | Not changed: C2's not-found page |
| games/only-the-organizer-can-open-a-game#changing-someone-else-s-game | Not changed: C2's not-found page |
| games/only-the-organizer-can-open-a-game#signed-out-device-opens-a-game | Not a screen: C1's email step |
| games/only-the-organizer-can-open-a-game#signed-out-device-sends-a-change | Not a screen: C1's email step |
| games/failures-with-a-game#creating-fails | Not changed: C2's form |
| games/failures-with-a-game#adding-people-fails | Not changed: C2's form |
| games/failures-with-a-game#removing-someone-fails | No se pudo hacer el link nuevo, o quitar |
| games/failures-with-a-game#opening-a-game-fails | Not changed: C2's error page |
| games/failures-with-a-game#pressing-create-twice | Not changed: C2's form |
| games/failures-with-a-game#making-a-new-link-fails | No se pudo hacer el link nuevo, o quitar |
| games/failures-with-a-game#the-connection-drops-while-saving | No se pudo hacer el link nuevo, o quitar; for the list, C2's form |
| games/failures-with-a-game#the-connection-drops-while-creating | Sin conexión al crear |
| participants/send-each-person-their-link#share-from-a-phone | Menú para compartir del teléfono, then Link compartido |
| participants/send-each-person-their-link#copy-where-there-is-no-share-menu | Mensaje copiado |
| participants/send-each-person-their-link#can-t-share-or-copy | No se pudo compartir ni copiar |
| participants/send-each-person-their-link#close-the-share-menu | Menú para compartir del teléfono, "Cerrar" |
| participants/send-each-person-their-link#send-it-again | Not a screen: "Mandar link" on Vale's row, twice |
| participants/send-each-person-their-link#saving-that-it-was-sent-fails | No se pudo anotar que se mandó |
| participants/send-each-person-their-link#the-connection-drops-after-sending | Sin conexión después de mandar |
| participants/send-each-person-their-link#send-a-replaced-link-when-the-newer-one-was-used | El link mandado no servía, pero ya entró |
| participants/send-each-person-their-link#tap-send-twice | Not a screen: Menú para compartir del teléfono |
| participants/send-each-person-their-link#send-a-link-that-was-replaced | El link mandado ya no servía |
| participants/send-each-person-their-link#send-a-link-to-someone-removed | Se mandó a alguien ya quitado |
| participants/send-each-person-their-link#send-a-link-to-someone-who-just-joined | Un link en cada estado: Pedro's row |
| participants/remove-a-person#remove-someone | Su link no se mandó, "Quitar del juego", then Persona quitada |
| participants/remove-a-person#change-of-mind | Any person's options, "Cancelar" or Escape |
| participants/remove-a-person#remove-someone-who-joined | Ya entró, "Quitar del juego"; for the person, No funciona |
| participants/remove-a-person#organizer-can-t-be-removed | Un link en cada estado: Ana has no options |
| participants/remove-a-person#already-removed | Not a screen: the list without the person, and no notice |
| personal-links/confirm-who-you-are#yes-it-s-me | ¿Sos Juan?, "Sí, soy yo", then Recién entrado |
| personal-links/confirm-who-you-are#what-an-unused-link-shows | ¿Sos Juan? |
| personal-links/confirm-who-you-are#a-message-app-opens-the-link-for-a-preview | Not a screen: ¿Sos Juan? afterwards |
| personal-links/confirm-who-you-are#this-isn-t-me | No soy yo |
| personal-links/confirm-who-you-are#the-organizer-opens-a-person-s-link | Lo abre quien organiza |
| personal-links/confirm-who-you-are#the-organizer-opens-a-used-link | Lo abre quien organiza, ya usado |
| personal-links/confirm-who-you-are#confirm-before-the-scripts-load | Not a screen: ¿Sos Juan?, then Recién entrado |
| personal-links/confirm-who-you-are#the-organizer-sends-the-confirmation-directly | Not a screen: Lo abre quien organiza |
| personal-links/one-device-per-link#reopen-on-the-same-device | Al volver |
| personal-links/one-device-per-link#back-after-months | Not a screen: Al volver |
| personal-links/one-device-per-link#open-on-a-second-device | Ya se usó en otro dispositivo |
| personal-links/one-device-per-link#two-devices-confirm-at-the-same-time | Recién entrado on one; Ya se usó en otro dispositivo on the other |
| personal-links/one-device-per-link#two-people-share-a-device | Not a screen: each one's Al volver |
| personal-links/one-device-per-link#signing-out-of-an-account | Not a screen: Al volver |
| personal-links/a-new-link-replaces-the-old-one#somebody-else-used-the-link | Ya entró, "Hacer un link nuevo"; for the other device, No funciona |
| personal-links/a-new-link-replaces-the-old-one#making-a-new-link | Haciendo un link nuevo (cargando), then Link nuevo hecho |
| personal-links/a-new-link-replaces-the-old-one#sent-to-the-wrong-chat | Todavía no entró, "Hacer un link nuevo"; for the old link, No funciona |
| personal-links/a-new-link-replaces-the-old-one#a-link-never-marked-as-sent | Su link no se mandó, "Hacer un link nuevo"; for the old link, No funciona |
| personal-links/a-new-link-replaces-the-old-one#the-person-joined-meanwhile | Entró mientras tanto |
| personal-links/a-new-link-replaces-the-old-one#already-replaced-or-removed | Ya tenía un link nuevo; for Vale, the list without the person |
| personal-links/links-that-don-t-work#replaced-removed-or-made-up | No funciona |
| personal-links/links-that-don-t-work#a-device-that-lost-its-access | No funciona |
| personal-links/links-that-don-t-work#another-person-s-page | No funciona |
| personal-links/the-participant-s-page#what-a-participant-sees | Al volver |
| personal-links/the-participant-s-page#who-has-joined-stays-private | Al volver |
| personal-links/the-participant-s-page#the-game-changed | El juego cambió |
| personal-links/the-participant-s-page#a-participant-sends-a-change | Not a screen: C1's email step |
| personal-links/links-opened-inside-another-app#opened-inside-instagram | Abierto adentro de otra app, then Adentro de otra app, link copiado |
| personal-links/links-opened-inside-another-app#the-link-can-t-be-copied | Adentro de otra app, no se pudo copiar |
| personal-links/links-opened-inside-another-app#opened-in-a-phone-s-browser | ¿Sos Juan? |
| personal-links/links-stay-private#what-the-server-answers | Not a screen |
| personal-links/links-stay-private#a-failure-is-logged | Not a screen: No se pudo entrar |
| personal-links/failures-with-a-link#confirming-fails | No se pudo entrar |
| personal-links/failures-with-a-link#opening-a-link-fails | Algo salió mal al abrir el link |
| personal-links/failures-with-a-link#tapping-yes-twice | Entrando (cargando) |
| personal-links/failures-with-a-link#the-answer-is-lost-on-the-way | No se pudo entrar, then Recién entrado |
| personal-links/failures-with-a-link#a-browser-that-keeps-no-cookies | El navegador no guarda nada |

## States, sizes and accessibility

- **States:** empty (nobody but the organizer), loading (confirming, making a new link,
  removing), error (sending, confirming, making a new link, opening) and success.
- **Sizes:** all 44 states were checked at 375 and 320 px wide: nothing overflows, with
  names of 40 characters and a game's name of 60, and every target is at least 44 × 44 px.
  At 320 px a long name breaks inside a word in the organizer's list, which is accepted.
- **Keyboard:** every action is a button. The options are a modal dialog: focus moves into
  it, Escape and "Cancelar" close it, and focus goes back to the button that opened it.
  After making a new link focus goes to that person's "Mandar link"; after removing, to the
  heading above the list.
- **Headings:** one `h1` per screen. How many people play is an `h2`.
- **Screen readers:** "Mandar link" and "⋯" name the person. What happened is a polite
  status in the person's row, and a failure an alert.
- **Contrast:** the same colours as C1 and C2, which meet WCAG AA. Where a link stands is
  text, never colour alone.

## Tokens and components

- **Used as they are:** the tokens, header, buttons, notice, people's rows, error screen and
  the dialog's look.
- **Changed:** a person's row gets where their link stands, "Mandar link", and "⋯" in place
  of the ✕.
- **New:** the options dialog (C1's asks one yes-or-no question; this one offers two actions),
  the message to copy by hand, and the "what's next" card. A link's screens reuse the
  not-found page's layout.
- **Placeholders:** illustrations, as in C1. The share menu is drawn: the real one belongs
  to the phone.
