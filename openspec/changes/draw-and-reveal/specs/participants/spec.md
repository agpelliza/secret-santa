## ADDED Requirements

### Requirement: The list closes with the draw
Once a game is drawn (see the draw spec), nobody SHALL be added to it or removed from it, whatever the
rest of this spec allows before. The game's page SHALL offer neither, and the page to add people SHALL open the game's page
instead. A request sent from a page that was already open SHALL change nothing, and the
game's page SHALL say that the draw was already done. Sending links and making new ones SHALL still be possible.

#### Scenario: After the draw
- **WHEN** the game is drawn, and Ana opens it and Juan's options
- **THEN** the page has no "Agregar personas", and his options have "Hacer un link nuevo" and "Cancelar" but no "Quitar del juego"

#### Scenario: Adding from an open page
- **WHEN** Ana has "Agregar personas" open, draws in another tab, and then adds Luz
- **THEN** the game's page opens with "El sorteo ya se hizo, así que eso ya no se puede cambiar.", without Luz

#### Scenario: Removing from an open page
- **WHEN** Ana has Juan's options open, draws in another tab, and then taps "Quitar del juego"
- **THEN** the page says "El sorteo ya se hizo, así que eso ya no se puede cambiar.", Juan is still in the game, and everyone still gives to the same person

#### Scenario: Removing and drawing at the same time
- **WHEN** a request to remove Juan and one to draw arrive at the same moment
- **THEN** either he is removed and nobody gives to him, or the game is drawn with him in it

#### Scenario: Opening the page to add people
- **WHEN** the game is drawn and Ana opens the address to add people
- **THEN** the game's page opens with "El sorteo ya se hizo, así que eso ya no se puede cambiar."
