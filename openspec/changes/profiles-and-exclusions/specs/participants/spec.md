## MODIFIED Requirements

### Requirement: Remove a person
The organizer SHALL be able to remove anyone but themselves, from the person's options on
the game's page. The options SHALL say, beside the button, that what the person wrote is
deleted and their link stops working, and offer a way out. Removing a person SHALL delete
from the app their name, their profile, their wishes, what they chose about exclusions and every
exclusion that names them, and their link and their device's access with it.

#### Scenario: Remove someone
- **WHEN** an organizer opens the options of Juan, who has a profile and a wish, which say "Se borran su nombre, su perfil y sus deseos, y su link deja de funcionar." beside "Quitar del juego", and taps it
- **THEN** Juan is no longer in the list, the page says "Quitamos a Juan.", and neither his name nor anything he wrote is stored any more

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
