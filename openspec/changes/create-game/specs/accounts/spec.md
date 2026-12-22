## MODIFIED Requirements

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
