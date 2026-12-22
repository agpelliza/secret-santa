## Applicability

Applicable

## How to view

Open `prototype/index.html` in a browser. The panel on the left lists every screen
and state. The phone also works on its own: any 6 digits except `000000` count as
the right code. Choose "Computadora" to see the large-screen layout.

## Coverage

| Scenario id | Where shown |
|---|---|
| accounts/home-page#signed-out-visitor | Inicio, sin sesión |
| accounts/home-page#signed-in-visitor | Not a screen: a redirect to "Mis juegos, vacío" |
| accounts/ask-for-a-sign-in-code#valid-email | Paso 1 "Vacío", then "Esperando el código" |
| accounts/ask-for-a-sign-in-code#incomplete-email | Email incompleto |
| accounts/ask-for-a-sign-in-code#code-email-content | El email con el código |
| accounts/ask-for-a-sign-in-code#ask-for-another-code | Otro código mandado |
| accounts/ask-for-a-sign-in-code#new-code-new-tries | Otro código mandado, then Código incorrecto (4 tries left again) |
| accounts/ask-for-a-sign-in-code#address-the-sign-in-service-rejects | Email incompleto |
| accounts/ask-for-a-sign-in-code#another-device-asked-later | Volver después de 15 minutos |
| accounts/ask-for-a-sign-in-code#change-the-email | "Usar otro email", or the header's back button, on any code state returns to the email step, filled in |
| accounts/ask-for-a-sign-in-code#another-code-refused | Otro código, demasiado pronto; Otro código, 5 en una hora; Otro código, muchos pedidos desde esta conexión; Otro código, cupo diario agotado |
| accounts/ask-for-a-sign-in-code#another-code-can-t-be-sent | Otro código, no se pudo mandar |
| accounts/ask-for-a-sign-in-code#code-step-after-15-minutes | Volver después de 15 minutos |
| accounts/ask-for-a-sign-in-code#another-code-restarts-the-15-minutes | Not a screen: "Otro código mandado", then "Mis juegos, vacío" |
| accounts/ask-for-a-sign-in-code#reopen-the-code-step | Not a screen: "Esperando el código" again |
| accounts/ask-for-a-sign-in-code#empty-after-signing-out | Paso 1 "Vacío" |
| accounts/ask-for-a-sign-in-code#same-account-whatever-the-letter-case | Not a screen: the address is shown in lower case on the code step and in Mi cuenta |
| accounts/sign-in-with-the-code#correct-code | Esperando el código, then "Mis juegos, vacío" |
| accounts/sign-in-with-the-code#wrong-code | Código incorrecto |
| accounts/sign-in-with-the-code#last-try-left | Queda 1 intento |
| accounts/sign-in-with-the-code#fifth-wrong-try | Quinto intento, o más |
| accounts/sign-in-with-the-code#code-pasted-with-spaces | Not a screen: lands on "Mis juegos, vacío" |
| accounts/sign-in-with-the-code#unrecognized-answer-counts-as-a-wrong-try | Código incorrecto |
| accounts/sign-in-with-the-code#not-six-digits | No son 6 números |
| accounts/sign-in-with-the-code#expired-code | Código vencido |
| accounts/sign-in-with-the-code#tries-sent-at-the-same-time | Not a screen: each answer is "Quinto intento, o más" or "Código incorrecto" |
| accounts/sign-in-with-the-code#too-many-wrong-tries | Quinto intento, o más |
| accounts/sign-in-with-the-code#code-can-t-be-checked | No se pudo revisar |
| accounts/failures-on-the-app-s-side#failure-while-asking-for-a-code | Paso 1: Algo salió mal |
| accounts/failures-on-the-app-s-side#failure-that-can-t-be-undone | Otro código, algo salió mal; then Código vencido |
| accounts/failures-on-the-app-s-side#failure-after-the-code-was-sent | Paso 1: Algo salió mal, or Otro código, algo salió mal; then Código vencido |
| accounts/failures-on-the-app-s-side#failure-while-checking-a-code | Paso 2: Algo salió mal |
| accounts/failures-on-the-app-s-side#failure-while-giving-a-try-back | Paso 2: Algo salió mal |
| accounts/failures-on-the-app-s-side#failure-while-opening-a-page | Algo salió mal al abrir una página |
| accounts/failures-on-the-app-s-side#failure-after-the-code-was-accepted | Algo salió mal después de aceptar el código |
| accounts/failures-on-the-app-s-side#pressing-twice | Revisando (cargando) |
| accounts/limits-on-sign-in-codes#too-soon-for-another-code | Otro código, demasiado pronto |
| accounts/limits-on-sign-in-codes#too-many-codes-for-one-email | 5 códigos en una hora |
| accounts/limits-on-sign-in-codes#too-many-requests-from-one-network | Muchos pedidos desde esta conexión |
| accounts/limits-on-sign-in-codes#ipv6-addresses-in-one-block | Muchos pedidos desde esta conexión |
| accounts/limits-on-sign-in-codes#too-many-wrong-codes-from-one-network | Muchos códigos mal desde esta conexión |
| accounts/limits-on-sign-in-codes#code-request-after-many-failed-checks | Muchos pedidos desde esta conexión |
| accounts/limits-on-sign-in-codes#new-emails-daily-share-used-up | Cupo diario agotado |
| accounts/limits-on-sign-in-codes#existing-accounts-keep-their-share | Not a screen: Paso 1 "Vacío", then "Esperando el código" |
| accounts/limits-on-sign-in-codes#daily-email-budget-used-up | Cupo diario agotado |
| accounts/limits-on-sign-in-codes#sending-takes-too-long | No sabemos si salió |
| accounts/limits-on-sign-in-codes#tries-after-a-send-that-took-too-long | No sabemos si salió, then Código incorrecto |
| accounts/limits-on-sign-in-codes#refused-requests-keep-nothing | Not a screen |
| accounts/limits-on-sign-in-codes#email-can-t-be-sent | No se pudo mandar |
| accounts/remember-the-device#reopen-the-app | Not a screen: lands on "Mis juegos, vacío" |
| accounts/remember-the-device#back-after-months | Not a screen: lands on "Mis juegos, vacío" |
| accounts/remember-the-device#unused-for-over-400-days | Not a screen: lands on Paso 1 "Vacío" |
| accounts/remember-the-device#two-devices | Not a screen |
| accounts/remember-the-device#signed-out-device-opens-my-games | Not a screen: lands on Paso 1 "Vacío" |
| accounts/remember-the-device#signed-in-device-opens-sign-in | Not a screen: lands on "Mis juegos, vacío" |
| accounts/sign-out#sign-out-of-this-device | Mi cuenta, "Cerrar sesión", then Inicio |
| accounts/sign-out#sign-out-of-every-device | Confirmar cerrar en todos, "Cerrar en todos", then Inicio |
| accounts/sign-out#the-other-device-afterwards | Not a screen: lands on Paso 1 "Vacío" |
| accounts/sign-out#signing-out-fails | No se pudo cerrar sesión |
| accounts/sign-out#cancel-signing-out-everywhere | Confirmar cerrar en todos, "Cancelar" |
| accounts/my-games#no-games | Mis juegos, vacío |
| localization/spanish-argentina#pages-declare-spanish | Every screen (`lang="es-AR"`) |
| localization/spanish-argentina#page-not-found-in-spanish | Página no encontrada |
| localization/spanish-argentina#emails-in-spanish | El email con el código |

## States, sizes and accessibility

- **States:**
  - Empty: the email step, and My games with no games.
  - Loading: "Mandando…" while a code is sent, "Revisando…" while one is checked,
    "Cerrando sesión…" while signing out. A busy button is disabled and marked
    `aria-busy`, so it can't be sent twice.
  - Error: every limit, a wrong or expired code, the last try, too many tries, a code that can't be checked, a sign-in started too long ago, sending failing or not answering, and failures on the app's side.
  - Success: "Te mandamos otro código", and landing on My games.
- **Sizes:**
  - Phone at 375 px wide, which also works at 320 px.
  - Large screens keep the same single column, at most 440 px wide and centered.
  - Dialogs are bottom sheets on phones and centered on large screens.
- **Keyboard:**
  - Every action is a button or a form.
  - Enter submits each step.
  - Focus moves to the new screen's heading, to the field with an error, or to
    "Cancelar" when the dialog opens.
- **Headings:** each screen has one `h1`, the heading the specs name; the header's
  title is a heading only where it is the page's main one.
- **Screen readers:**
  - Errors are announced (`role="alert"`) and tied to their field with
    `aria-describedby`.
  - The confirmation is an `alertdialog`.
- **Autofill and keyboards:**
  - The email field uses `autocomplete="email"`.
  - The code field uses `autocomplete="one-time-code"` and a numeric keyboard.
- **Contrast:** text and buttons meet WCAG AA on white. Errors are marked by text
  as well as colour.
- **Touch targets:** at least 44 × 44 px.

## Tokens and components

- **Tokens:** the app has none yet. This prototype uses those of the agreed UX
  prototype (`docs/product/prototype.html`): ink, muted, line, soft, accent,
  accent-soft, ok and error. C1 turns them into CSS custom properties in
  `src/app/globals.css`.
- **Components, new because the app has none yet:**
  - the screen header, with a back button and the account button;
  - primary, secondary and danger buttons;
  - a text link button;
  - a text field with its error;
  - the one-time-code field;
  - a notice (error or success);
  - a confirmation dialog;
  - the empty state.

  They follow the UX prototype's look. Illustrations are placeholders.
