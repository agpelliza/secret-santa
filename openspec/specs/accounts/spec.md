# accounts Specification

## Purpose
Lets people sign in with an email and a one-time code, keeps each device signed in
until they sign out, and gives each account a place that lists its games.

## Requirements

### Requirement: Home page
The public home page SHALL show the app's name as its heading, one line on what it
does, and an "Ingresar" button that opens the sign-in page. A device that is already
signed in SHALL be taken from the home page to My games.

#### Scenario: Signed-out visitor
- **WHEN** a device that is not signed in opens the home page
- **THEN** its main heading is "Amigo invisible", it shows "Organizá tu amigo invisible sin papelitos.", and its "Ingresar" button opens the sign-in page

#### Scenario: Signed-in visitor
- **WHEN** a signed-in device opens the home page
- **THEN** it is taken to My games

### Requirement: Ask for a sign-in code
Anyone SHALL be able to ask for a sign-in code by typing an email address. The app
SHALL treat the address without surrounding spaces and without regard to letter
case. It SHALL email a 6-digit code to that address, then ask for the code, showing
where it was sent. The answer SHALL be the same whether or not an account exists for
the address, except when the new emails' daily share is used up (see Limits on
sign-in codes). A new code that is sent SHALL make any earlier code for that address
stop working, and SHALL get its own 5 tries, except after a send that took too
long: then the person can't tell which code is live, so whichever one they type has
only the tries the earlier code had left. A request for another code that is
refused, or that the email service fails to send, SHALL leave the earlier code as it
was; a failure in the app itself is covered by Failures on the app's side. The code step SHALL last 15
minutes after the latest code was sent, judged by the server, for typing a code and
for asking for another; while it lasts, reopening the sign-in page SHALL show it,
unless the person chose "Usar otro email" or went back, and after that the sign-in
page SHALL show the email step. A code SHALL be accepted only on the device that
asked for it; on any other device, typing it or asking for another SHALL show the
email step with "Pasó mucho tiempo. Escribí tu email de nuevo." without counting a
try. Signing in or out SHALL make the device forget the address, so the
next sign-in starts from an empty email step.

#### Scenario: Valid email
- **WHEN** a visitor types "ana@example.com" and taps "Mandame el código"
- **THEN** an email with a 6-digit code reaches ana@example.com, and the app shows "Escribí el código que te mandamos", saying it was sent to ana@example.com and expires in 10 minutes

#### Scenario: Incomplete email
- **WHEN** a visitor types "ana@" and taps "Mandame el código"
- **THEN** the app shows "Escribí un email completo, como ana@ejemplo.com." next to the field and sends no email

#### Scenario: Address the sign-in service rejects
- **WHEN** a person asks for a code for an address the app's own check accepts but the sign-in service rejects as invalid, such as "ana@ejemplo..com"
- **THEN** the app shows "Escribí un email completo, como ana@ejemplo.com.", sends nothing, and no limit is used up

#### Scenario: Code email content
- **WHEN** a code email is sent
- **THEN** its sender name is "Amigo invisible", its subject is "Tu código para entrar: " followed by the code, its body contains the code, "Vence en 10 minutos." and "Si no pediste este código, ignorá este email", and it contains no link

#### Scenario: Ask for another code
- **WHEN** a person on the code step taps "Mandame otro código" after the wait between codes has passed
- **THEN** a new code is emailed, the app shows "Te mandamos otro código. Usá el último que te llegue.", and the earlier code no longer signs in

#### Scenario: New code, new tries
- **WHEN** a person typed 3 wrong codes, asks for another code, and types a wrong code for the new one
- **THEN** the app shows "Ese código no es correcto. Te quedan 4 intentos."

#### Scenario: Change the email
- **WHEN** a person on the code step taps "Usar otro email", or the back button in the app's header
- **THEN** the app returns to the email step with the address filled in, ready to edit, and reopening the sign-in page shows the email step

#### Scenario: Another code refused
- **WHEN** a person on the code step taps "Mandame otro código" and a limit refuses it
- **THEN** the app stays on the code step and shows that limit's message, and the earlier code still signs in, with the tries it had left

#### Scenario: Another code can't be sent
- **WHEN** a person on the code step taps "Mandame otro código" and the email service fails
- **THEN** the app stays on the code step and shows "No pudimos mandar el código. Probá de nuevo en unos minutos.", and the earlier code still signs in, with the tries it had left

#### Scenario: Code step after 15 minutes
- **WHEN** a person submits a code, or asks for another, more than 15 minutes after the latest code was sent to them
- **THEN** the app returns to the email step and shows "Pasó mucho tiempo. Escribí tu email de nuevo."

#### Scenario: Another device asked later
- **WHEN** a person asks for a code on one device, then for another on a second device, and types the second code on the first device
- **THEN** the first device shows the email step with "Pasó mucho tiempo. Escribí tu email de nuevo.", and the second code still signs in on the second device with all 5 tries

#### Scenario: Another code restarts the 15 minutes
- **WHEN** a person asks for another code 14 minutes after the first, and types the new code 3 minutes later
- **THEN** the device is signed in

#### Scenario: Reopen the code step
- **WHEN** a person who was sent a code 5 minutes ago opens the sign-in page again on the same device
- **THEN** the app shows the code step for the same address

#### Scenario: Empty after signing out
- **WHEN** a person signs out and then taps "Ingresar"
- **THEN** the app shows the email step with the field empty

#### Scenario: Same account whatever the letter case
- **WHEN** a person signs in once as "ana@example.com" and later as " Ana@Example.COM "
- **THEN** both reach the same account, and My account shows ana@example.com

### Requirement: Sign in with the code
Typing the latest code for an email, within 10 minutes of it being sent, SHALL
sign the device in and take it to My games. The first time a code is verified for
an email, the app SHALL create the account for it. Each code SHALL allow 5 tries in
all, counted when the try is made, so tries sent at the same time cannot get past
the limit. A wrong try SHALL say how many tries are left; the fifth wrong try, and
any try after it, SHALL say the code is used up, even if the right code is typed.
Spaces anywhere in a typed or pasted code SHALL be ignored. Input that isn't 6 digits
after that SHALL NOT count as a try. If the sign-in service can't be reached, doesn't
answer in time, or reports a failure on its own side, the code can't be checked and
the try SHALL NOT count. Any other answer that isn't a success, including one the
app doesn't recognize, SHALL count as a wrong try, so a change in the service can
never lift the limits.

#### Scenario: Correct code
- **WHEN** a person types the code they were sent, within 10 minutes
- **THEN** the device is signed in and shows My games

#### Scenario: Wrong code
- **WHEN** a person types 6 digits that are not their code, for the first time
- **THEN** the app shows "Ese código no es correcto. Te quedan 4 intentos.", and the device stays signed out

#### Scenario: Last try left
- **WHEN** a person types their fourth wrong code
- **THEN** the app shows "Ese código no es correcto. Te queda 1 intento."

#### Scenario: Fifth wrong try
- **WHEN** a person types their fifth wrong code
- **THEN** the app shows "Probaste demasiadas veces con este código. Pedí uno nuevo.", and the device stays signed out

#### Scenario: Too many wrong tries
- **WHEN** a person has typed 5 wrong codes and then types the right one
- **THEN** the app shows "Probaste demasiadas veces con este código. Pedí uno nuevo.", and the device stays signed out

#### Scenario: Tries sent at the same time
- **WHEN** 10 wrong codes for one email are sent at the same moment
- **THEN** at most 5 of them are checked against the code, and the rest are answered "Probaste demasiadas veces con este código. Pedí uno nuevo."

#### Scenario: Code pasted with spaces
- **WHEN** a person pastes " 482 913 " and their code is 482913
- **THEN** the device is signed in

#### Scenario: Not six digits
- **WHEN** a person types "12345" and taps "Entrar"
- **THEN** the app shows "El código tiene 6 números." and the tries left do not change

#### Scenario: Expired code
- **WHEN** a person types their code more than 10 minutes after it was sent
- **THEN** the app shows "Este código venció. Pedí uno nuevo.", and the device stays signed out

#### Scenario: Code can't be checked
- **WHEN** the sign-in service can't be reached, doesn't answer within 10 seconds, or reports a failure on its own side while a code is being checked
- **THEN** the app shows "No pudimos revisar el código. Probá de nuevo en unos minutos.", the device stays signed out, and the tries left do not change

#### Scenario: Unrecognized answer counts as a wrong try
- **WHEN** the sign-in service turns down a code with an answer the app doesn't recognize, on the code's first try
- **THEN** the app shows "Ese código no es correcto. Te quedan 4 intentos."

### Requirement: Failures on the app's side
When something fails in the app itself, such as its database, while asking for or
checking a code, the app SHALL show "Algo salió mal. Probá de nuevo en unos
minutos.", SHALL stay on the step it was asked from, and SHALL leave the device
signed out.
- **Asking for a code:** a failure before any email is sent SHALL NOT use up a
  limit, as long as the app can undo what it recorded. When it can't, because the
  failure is in the app's own database, or when the failure comes after the email
  was sent, the request SHALL count toward the limits, and no code for that email
  SHALL sign in until a new one is sent; typing one shows "Este código venció. Pedí
  uno nuevo."
- **Checking a code:** a failure before the try is counted SHALL NOT count it, and
  the code SHALL keep working. A try the app has counted SHALL stay counted if the
  app then can't give it back.

A failure after the sign-in service
accepted a code means that code is used up: the app SHALL show "Algo salió mal. Pedí
un código nuevo." If opening My games or My account fails, the app SHALL show an
error page in Spanish with a way to try again. Once a page has loaded, every button
that sends a form SHALL show that it is working and SHALL NOT send it twice; before
that, a second request counts like any other.

#### Scenario: Failure while asking for a code
- **WHEN** the app's database fails before it has recorded the request for a code
- **THEN** the app shows "Algo salió mal. Probá de nuevo en unos minutos.", sends nothing, no limit is used up, and an earlier code still signs in, with the tries it had left

#### Scenario: Failure that can't be undone
- **WHEN** the app recorded a request for another code, and its database then fails before the email is sent and while it tries to undo the request
- **THEN** the app shows "Algo salió mal. Probá de nuevo en unos minutos.", sends nothing, the request counts toward the limits, and typing the earlier code shows "Este código venció. Pedí uno nuevo."

#### Scenario: Failure after the code was sent
- **WHEN** the email service sends a code but the app then fails to record it
- **THEN** the app shows "Algo salió mal. Probá de nuevo en unos minutos.", the request counts toward the limits, and typing the code that was emailed, or an earlier one, shows "Este código venció. Pedí uno nuevo."

#### Scenario: Failure while checking a code
- **WHEN** the app's database fails before it has counted a try for a typed code
- **THEN** the app shows "Algo salió mal. Probá de nuevo en unos minutos.", the tries left do not change, and the code still signs in

#### Scenario: Failure while giving a try back
- **WHEN** the sign-in service can't check a code, and the app's database then fails while giving the try back
- **THEN** the app shows "Algo salió mal. Probá de nuevo en unos minutos.", and that try stays counted

#### Scenario: Failure while opening a page
- **WHEN** the app's database fails while a signed-in device opens My games
- **THEN** the page's heading is "Algo salió mal", it says "Probá de nuevo en unos minutos.", and it has a "Reintentar" button that reloads it

#### Scenario: Failure after the code was accepted
- **WHEN** the sign-in service accepts a code but the app then fails to sign the device in
- **THEN** the app shows "Algo salió mal. Pedí un código nuevo.", and the device stays signed out

#### Scenario: Pressing twice
- **WHEN** a person taps "Entrar" twice quickly on a page that has loaded
- **THEN** the button shows "Revisando…" and only one try is counted

### Requirement: Limits on sign-in codes
A network address SHALL mean an IPv4 address, or the first 64 bits (the /64 prefix)
of an IPv6 address. The app SHALL refuse to send a code, and say why, when:
- the same email was sent a code less than 60 seconds ago;
- the same email was sent 5 codes in the last hour;
- 20 codes were asked for from the same network address in the last hour, whether
  they were sent or refused;
- 30 codes were typed from the same network address in the last hour without
  signing in, whether wrong, expired or used up (in this case it also refuses to
  check codes from that address, without counting a try);
- the app sent 30 code emails in the last 24 hours, across all emails;
- the email has no account yet, and the app sent 20 codes to emails with no account
  in the last 24 hours.

So at least 10 of each 24 hours' codes are always left for existing accounts. The
last limit tells a new email apart from an existing one; the maintainer accepted
that on 2026-12-14. A refusal SHALL NOT send an email, create an account, or store
the address. If the email can't be sent, the app SHALL say so and ask the person to
try again later; if the app can't tell whether it was sent, it SHALL say so and
count the code as sent.

#### Scenario: Too soon for another code
- **WHEN** a code was sent to an email less than 60 seconds ago and another is asked for
- **THEN** the app shows "Esperá un minuto para pedir otro código." and sends nothing

#### Scenario: Too many codes for one email
- **WHEN** 5 codes were sent to an email in the last hour and another is asked for
- **THEN** the app shows "Ya pediste varios códigos. Probá de nuevo en una hora." and sends nothing

#### Scenario: Too many requests from one network
- **WHEN** 20 codes were asked for from one network address in the last hour, each for a different email, and another is asked for from it
- **THEN** the app shows "Hubo muchos intentos desde esta conexión. Probá de nuevo en una hora." and sends nothing

#### Scenario: IPv6 addresses in one block
- **WHEN** 20 codes were asked for from IPv6 addresses that share their first 64 bits, and another is asked for from a different address in that block
- **THEN** the app shows "Hubo muchos intentos desde esta conexión. Probá de nuevo en una hora." and sends nothing

#### Scenario: Too many wrong codes from one network
- **WHEN** 30 codes were typed from one network address in the last hour without signing in, for any emails, and a code is typed from it
- **THEN** the app shows "Hubo muchos intentos desde esta conexión. Probá de nuevo en una hora." without checking the code, and the tries left for that email do not change

#### Scenario: Code request after many failed checks
- **WHEN** 30 codes were typed from one network address in the last hour without signing in, and a code is asked for from it
- **THEN** the app shows "Hubo muchos intentos desde esta conexión. Probá de nuevo en una hora." and sends nothing

#### Scenario: New emails' daily share used up
- **WHEN** the app sent 20 codes to emails with no account in the last 24 hours, and an email with no account asks for a code
- **THEN** the app shows "Hoy se mandaron muchos códigos. Probá de nuevo más tarde." and sends nothing

#### Scenario: Existing accounts keep their share
- **WHEN** the app sent 20 codes to emails with no account in the last 24 hours, and an email with an account asks for a code
- **THEN** the code is sent

#### Scenario: Daily email budget used up
- **WHEN** the app has sent 30 code emails in the last 24 hours and an email with an account asks for a code
- **THEN** the app shows "Hoy se mandaron muchos códigos. Probá de nuevo más tarde." and sends nothing

#### Scenario: Refused requests keep nothing
- **WHEN** a code for an email with no account is refused by any limit
- **THEN** no account is created for that address, nothing stored about earlier requests changes, and the address itself is stored nowhere

#### Scenario: Email can't be sent
- **WHEN** the email service refuses or fails to send a code
- **THEN** the app shows "No pudimos mandar el código. Probá de nuevo en unos minutos.", stays on the step it was asked from, and the failed request uses up none of the limits

#### Scenario: Sending takes too long
- **WHEN** the email service doesn't answer within 10 seconds
- **THEN** the app shows the code step with "No sabemos si el código salió. Si no te llega en unos minutos, pedí otro.", and counts the code as sent

#### Scenario: Tries after a send that took too long
- **WHEN** a person made 3 wrong tries, asked for another code, and the email service didn't answer within 10 seconds
- **THEN** whichever code they type next has 2 tries left

### Requirement: Remember the device
A signed-in device SHALL stay signed in, with no new code, until the person signs
out on it or on every device, or until it goes more than 400 days without being
used, or until its account is deleted for not being used (see the data-retention spec). Each visit SHALL restart those 400 days. Signing in on one device SHALL NOT
sign out any other. Pages for signed-in people SHALL send a device that isn't
signed in to the sign-in page, and the sign-in page SHALL send a signed-in device
to My games.

#### Scenario: Reopen the app
- **WHEN** a signed-in person closes the browser and opens the app again
- **THEN** they see My games without being asked for a code

#### Scenario: Back after months
- **WHEN** a signed-in device is used again 300 days after its last visit
- **THEN** it is still signed in, and its 400 days start again from that visit

#### Scenario: Unused for over 400 days
- **WHEN** a device signed in, went unused for 401 days, and then opens My games
- **THEN** it is signed out and is taken to the sign-in page

#### Scenario: Two devices
- **WHEN** a person signs in on a second device
- **THEN** the first device is still signed in

#### Scenario: Signed-out device opens My games
- **WHEN** a device that is not signed in opens My games or My account
- **THEN** it is taken to the sign-in page

#### Scenario: Signed-in device opens sign-in
- **WHEN** a signed-in device opens the sign-in page
- **THEN** it is taken to My games

### Requirement: Sign out
My account SHALL show the account's email and offer "Cerrar sesión", which signs out
only this device, and "Cerrar sesión en todos los dispositivos", which first asks
for confirmation and then signs out every device of the account, this one included.
After signing out, the device SHALL show the home page. If the app can't sign out,
the device SHALL stay signed in, on My account, and show "Algo salió mal. Probá de
nuevo en unos minutos."; it SHALL NOT look signed out while any of its sessions
still works. A device signed out from
another device SHALL be taken to the sign-in page the next time it opens the home
page, the sign-in page or any signed-in page, and SHALL then stay there.

#### Scenario: Sign out of this device
- **WHEN** a person signed in on two devices taps "Cerrar sesión" on one
- **THEN** that device shows the home page and is signed out, and the other device is still signed in

#### Scenario: Sign out of every device
- **WHEN** a person signed in on two devices taps "Cerrar sesión en todos los dispositivos" on one and confirms
- **THEN** both devices are signed out, and the one used shows the home page

#### Scenario: The other device afterwards
- **WHEN** a device signed out from another device then opens the home page, the sign-in page and My games
- **THEN** each time it ends on the sign-in page, which stays put

#### Scenario: Signing out fails
- **WHEN** the app's database fails while a person signed in on two devices signs out of every device
- **THEN** My account shows "Algo salió mal. Probá de nuevo en unos minutos.", and both devices are still signed in

#### Scenario: Cancel signing out everywhere
- **WHEN** a person taps "Cerrar sesión en todos los dispositivos" and then "Cancelar"
- **THEN** no device is signed out

### Requirement: My games
My games SHALL be where a signed-in device lands, with a way to open My account. It
SHALL list every game the account organizes, and no others, each with its name, its
delivery date and "Organizás", and each opening its page. Games whose delivery date is
today or later come first, the nearest first; then the past ones, the most recent first.
Games with the same date are listed with the most recently created first.
It SHALL offer "Crear un juego". When the account has no games, it SHALL show "Todavía no
tenés juegos."

#### Scenario: No games
- **WHEN** an account with no games opens My games
- **THEN** its main heading is "Mis juegos", it shows "Todavía no tenés juegos.", and it has a button that opens My account and a "Crear un juego" button that opens the form

#### Scenario: Games in order
- **WHEN** an account has a game delivered last week, one for next month and one for tomorrow
- **THEN** My games lists tomorrow's, then next month's, then last week's, each with its name, its date and "Organizás"

#### Scenario: Games on the same day
- **WHEN** an account creates two games with the same delivery date
- **THEN** My games lists the one created last first

#### Scenario: Only my games
- **WHEN** another account has a game and this one doesn't
- **THEN** My games shows "Todavía no tenés juegos."
