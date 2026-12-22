## ADDED Requirements

### Requirement: Send each person their link
The game's page SHALL offer "Mandar link" for everyone but the organizer who hasn't joined.
It SHALL open the device's share menu with a message that names the person, the organizer
and the game, holds the person's link and asks not to forward it. Where there is no share
menu, or it fails, the app SHALL copy the message and say so; if it can't copy either, it
SHALL show the message so the person can copy it by hand. Once the message is shared or
copied, or shown, the person's link counts as sent. Closing the share menu without choosing
SHALL change nothing. What happened SHALL be shown in that person's row, so it is in view on
a long list. Until somebody uses a person's link or it is replaced, sending again
SHALL give the same link. While a message is being sent, more taps on "Mandar link" SHALL do
nothing. If the page was out of date, the app SHALL bring the list up to date, and SHALL say
so when the link just sent doesn't work. If the connection drops, the row SHALL show it as a
failure, and a message shown to copy by hand SHALL stay.

#### Scenario: Share from a phone
- **WHEN** Ana taps "Mandar link" for Juan on a device with a share menu, and picks an app
- **THEN** the shared message is "Hola, Juan. Ana te invitó a jugar al amigo invisible en «Navidad en familia». Este link es solo para vos, no lo reenvíes:" followed by Juan's link, and Juan's row says "Todavía no entró" and "Anotamos que le mandaste el link."

#### Scenario: Copy where there is no share menu
- **WHEN** Ana taps "Mandar link" for Juan on a device without a share menu
- **THEN** the same message is copied, and Juan's row says "Todavía no entró" and "Copiamos el mensaje para Juan. Pegalo donde quieras mandárselo."

#### Scenario: Can't share or copy
- **WHEN** the device can neither share nor copy
- **THEN** Juan's row says "Todavía no entró" and shows "Copiá este mensaje y mandáselo a Juan:" and the message with its link, ready to select

#### Scenario: Close the share menu
- **WHEN** Ana opens the share menu for Juan and closes it without choosing anything
- **THEN** Juan's row still says "Falta mandarle el link", and no error is shown

#### Scenario: Send it again
- **WHEN** Ana sends Juan's link twice before he uses it
- **THEN** both messages hold the same link, and it works

#### Scenario: Saving that it was sent fails
- **WHEN** the app's database fails just after Ana copies Juan's message
- **THEN** Juan's row shows "Algo salió mal. Probá de nuevo en unos minutos." and still says "Falta mandarle el link", and the link in the message works

#### Scenario: The connection drops after sending
- **WHEN** the device can neither share nor copy, and the connection drops while the app records that Juan's link was sent
- **THEN** Juan's row shows "Algo salió mal. Probá de nuevo en unos minutos." and still shows the message to copy, and the rest of the page stays

#### Scenario: Tap send twice
- **WHEN** Ana taps "Mandar link" for Juan again while the share menu is still open
- **THEN** nothing is copied, and the link isn't marked as sent until she picks an app

#### Scenario: Send a link that was replaced
- **WHEN** Ana has the game open in two tabs, makes a new link for Juan in one, and then sends his link from the other
- **THEN** in that tab Juan's row says "Falta mandarle el link" and "El link que mandaste ya no funciona, porque hay uno más nuevo. Mandáselo de nuevo.", and "Mandar link" now sends the new one

#### Scenario: Send a replaced link when the newer one was used
- **WHEN** Ana has the game open in two tabs, makes a new link for Juan in one, he joins with it, and she then sends his link from the other
- **THEN** in that tab Juan's row says "Ya entró" and "El link que mandaste no funciona, pero Juan ya entró con uno más nuevo."

#### Scenario: Send a link to someone removed
- **WHEN** Ana has the game open in two tabs, removes Juan in one, and then sends his link from the other
- **THEN** that tab shows the list without Juan, and "Juan ya no está en el juego. El link que mandaste no funciona."

#### Scenario: Send a link to someone who just joined
- **WHEN** Juan joins with his link while Ana has the game open, and she then sends him that same link
- **THEN** his row says "Ya entró", with no "Mandar link" and no error

## MODIFIED Requirements

### Requirement: Remove a person
The organizer SHALL be able to remove anyone but themselves, from the person's options on
the game's page. The options SHALL say, beside the button, that the
person's name is deleted and their link stops working, and offer a way out. Removing a person SHALL delete their name from the app, and their
link and their device's access with it.

#### Scenario: Remove someone
- **WHEN** an organizer opens Juan's options, which say "Se borra su nombre y su link deja de funcionar." beside "Quitar del juego", and taps it
- **THEN** Juan is no longer in the list, the page says "Quitamos a Juan.", and his name is no longer stored

#### Scenario: Change of mind
- **WHEN** an organizer opens Juan's options and taps "Cancelar" or presses Escape
- **THEN** Juan is still in the game, and focus goes back to the button that opened his options

#### Scenario: Remove someone who joined
- **WHEN** Juan has joined and Ana removes him
- **THEN** his device can no longer open his page, and his link shows "Este link no funciona"

#### Scenario: Organizer can't be removed
- **WHEN** an organizer opens their game, and also sends a request to remove themselves
- **THEN** the page offers no way to remove them, and the request changes nothing

#### Scenario: Already removed
- **WHEN** an organizer has the game open in two tabs, removes Juan in one, and then removes him in the other
- **THEN** the second tab shows the list without Juan, and no error
