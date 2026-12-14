## Purpose

Lets people sign in with an email and a one-time code, keeps each device signed in
until they sign out, and gives each account a place that lists its games.

## ADDED Requirements

### Requirement: Home page
The public home page SHALL show the app's name, one line on what it does, and an
"Ingresar" button that opens the sign-in page. A device that is already signed in
SHALL be taken from the home page to My games.

#### Scenario: Signed-out visitor
- **WHEN** a device that is not signed in opens the home page
- **THEN** it shows "Amigo invisible", the line "Organizá tu amigo invisible sin papelitos.", and an "Ingresar" button that opens the sign-in page

#### Scenario: Signed-in visitor
- **WHEN** a signed-in device opens the home page
- **THEN** it is taken to My games

### Requirement: Ask for a sign-in code
Anyone SHALL be able to ask for a sign-in code by typing an email address. The app
SHALL treat the address without surrounding spaces and without regard to letter
case. It SHALL email a 6-digit code to that address, then ask for the code, showing
where it was sent. The answer SHALL be the same whether or not an account exists
for the address. Asking for a new code SHALL make any earlier code for that address
stop working.

#### Scenario: Valid email
- **WHEN** a visitor types "ana@example.com" and taps "Mandame el código"
- **THEN** an email with a 6-digit code reaches ana@example.com, and the app asks for the code, saying it was sent to ana@example.com and expires in 10 minutes

#### Scenario: Incomplete email
- **WHEN** a visitor types "ana@" and taps "Mandame el código"
- **THEN** the app shows "Escribí un email completo, como ana@ejemplo.com." next to the field and sends no email

#### Scenario: Code email content
- **WHEN** a code email is sent
- **THEN** it comes from "Amigo invisible", is in Spanish, shows the 6-digit code, says the code expires in 10 minutes and that it can be ignored by anyone who didn't ask for it, and contains no link to sign in

#### Scenario: Ask for another code
- **WHEN** a person on the code step taps "Mandame otro código" after the wait between codes has passed
- **THEN** a new code is emailed, and the earlier code no longer signs in

#### Scenario: Change the email
- **WHEN** a person on the code step taps "Usar otro email"
- **THEN** the app returns to the email step with the address filled in, ready to edit

#### Scenario: Same account whatever the letter case
- **WHEN** a person signs in once as "ana@example.com" and later as " Ana@Example.COM "
- **THEN** both reach the same account, shown as ana@example.com

### Requirement: Sign in with the code
Typing the latest code for an email, within 10 minutes of it being sent, SHALL
sign the device in and take it to My games. The first time a code is verified for
an email, the app SHALL create the account for it. A code SHALL stop working after
5 wrong tries, even if the right code is typed afterwards. A wrong try SHALL say how
many tries are left. Input that isn't 6 digits SHALL NOT count as a try.

#### Scenario: Correct code
- **WHEN** a person types the code they were sent, within 10 minutes
- **THEN** the device is signed in and shows My games

#### Scenario: Wrong code
- **WHEN** a person types 6 digits that are not their code
- **THEN** the app shows "Ese código no es correcto. Te quedan 4 intentos.", and the device stays signed out

#### Scenario: Not six digits
- **WHEN** a person types "12345" and taps "Entrar"
- **THEN** the app shows "El código tiene 6 números." and the tries left do not change

#### Scenario: Expired code
- **WHEN** a person types their code more than 10 minutes after it was sent
- **THEN** the app shows "Este código venció. Pedí uno nuevo.", and the device stays signed out

#### Scenario: Too many wrong tries
- **WHEN** a person has typed 5 wrong codes and then types the right one
- **THEN** the app shows "Probaste demasiadas veces con este código. Pedí uno nuevo.", and the device stays signed out

### Requirement: Limits on sign-in codes
The app SHALL refuse to send a code, and say why, when:
- the same email was sent a code less than 60 seconds ago;
- the same email was sent 5 codes in the last hour;
- 30 codes were asked for from the same network address in the last hour;
- 30 wrong codes were typed from the same network address in the last hour (in this
  case it also refuses to check codes from that address);
- the app sent 30 code emails in the last 24 hours, across all accounts.

A refusal SHALL NOT send an email. If the email can't be sent for any other reason,
the app SHALL say so and ask the person to try again later.

#### Scenario: Too soon for another code
- **WHEN** a code was sent to an email less than 60 seconds ago and another is asked for
- **THEN** the app shows "Esperá un minuto para pedir otro código." and sends nothing

#### Scenario: Too many codes for one email
- **WHEN** 5 codes were sent to an email in the last hour and another is asked for
- **THEN** the app shows "Ya pediste varios códigos. Probá de nuevo en una hora." and sends nothing

#### Scenario: Too many requests from one network
- **WHEN** 30 codes were asked for from one network address in the last hour, for any emails, and another is asked for from it
- **THEN** the app shows "Hubo muchos intentos desde esta conexión. Probá de nuevo en una hora." and sends nothing

#### Scenario: Too many wrong codes from one network
- **WHEN** 30 wrong codes were typed from one network address in the last hour, for any emails, and a code is typed from it
- **THEN** the app shows "Hubo muchos intentos desde esta conexión. Probá de nuevo en una hora." without checking the code, and the device stays signed out

#### Scenario: Daily email budget used up
- **WHEN** the app has sent 30 code emails in the last 24 hours and someone asks for a code
- **THEN** the app shows "Hoy se mandaron muchos códigos. Probá de nuevo más tarde." and sends nothing

#### Scenario: Email can't be sent
- **WHEN** the email service refuses or fails to send a code
- **THEN** the app shows "No pudimos mandar el código. Probá de nuevo en unos minutos." and stays on the email step

### Requirement: Remember the device
A signed-in device SHALL stay signed in, with no new code, until the person signs
out on it or on every device, or until it goes more than 400 days without being
used. Each visit SHALL restart those 400 days. Signing in on one device SHALL NOT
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
- **WHEN** a device signed in and then went unused for 401 days, and is used again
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
After signing out, the device SHALL show the home page.

#### Scenario: Sign out of this device
- **WHEN** a person signed in on two devices taps "Cerrar sesión" on one
- **THEN** that device shows the home page and is signed out, and the other device is still signed in

#### Scenario: Sign out of every device
- **WHEN** a person signed in on two devices taps "Cerrar sesión en todos los dispositivos" on one and confirms
- **THEN** both devices are signed out, and the one used shows the home page

#### Scenario: Cancel signing out everywhere
- **WHEN** a person taps "Cerrar sesión en todos los dispositivos" and then "Cancelar"
- **THEN** no device is signed out

### Requirement: My games
My games SHALL list the games of the signed-in account, and SHALL link to My
account. An account with no games SHALL see "Todavía no tenés juegos."

#### Scenario: No games
- **WHEN** an account with no games opens My games
- **THEN** it shows "Todavía no tenés juegos." and a way to open My account
