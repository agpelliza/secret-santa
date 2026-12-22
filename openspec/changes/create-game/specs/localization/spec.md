## ADDED Requirements

### Requirement: Dates, money and plurals
Dates, amounts of money and counts SHALL be written as in Argentina: dates with the day
of the week and the month in words, amounts in pesos with "$" and dots between
thousands, and the singular for one. A game's delivery date SHALL be the same day for
everyone, whatever time zone their device is in.

#### Scenario: Date and budget
- **WHEN** a game has a delivery date of 24 December 2026 and a budget from 15000 to 25000
- **THEN** its page shows "Entrega: jueves, 24 de diciembre de 2026" and "Presupuesto: de $ 15.000 a $ 25.000"

#### Scenario: One person
- **WHEN** a game has only its organizer, who plays
- **THEN** its page shows "Juega 1 persona"

#### Scenario: Device in another time zone
- **WHEN** a device set to Tokyo's time zone opens a game with a delivery date of 24 December 2026
- **THEN** its page shows "Entrega: jueves, 24 de diciembre de 2026"
