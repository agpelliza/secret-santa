## MODIFIED Requirements

### Requirement: Links that don't work
For a link that was replaced, that belonged to someone removed, whose game was deleted, that is incomplete or that
never existed, the app SHALL give the same answer, and SHALL name nobody. It SHALL give the
same answer when a device that lost its access, or never had it, opens a participant's
page.

#### Scenario: Replaced, removed or made up
- **WHEN** a device opens a replaced link, the link of someone removed, a link to a deleted game, a link with its last letter missing, or a made-up one
- **THEN** each time the main heading is "Este link no funciona" and the page says "Puede que esté incompleto, que haya uno más nuevo o que el juego se haya borrado. Fijate en tus mensajes, o preguntale a quien organiza el juego."

#### Scenario: A device that lost its access
- **WHEN** Juan's page is open on a device, Ana makes a new link for him, and that page is loaded again
- **THEN** the device shows "Este link no funciona", with no name in what the server sent

#### Scenario: Another person's page
- **WHEN** Vale's device opens the address of Juan's page
- **THEN** it shows "Este link no funciona"
