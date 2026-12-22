# localization Specification

## Purpose
Sets the language people see in the app and its emails, and makes dates, money and
plural forms follow it. Spanish (Argentina) comes first; English comes later.

## Requirements

### Requirement: Spanish (Argentina)
Every page and every email SHALL be in Spanish as spoken in Argentina, using *vos*.
Every page SHALL declare its language as `es-AR`, so screen readers pronounce it
correctly, and its text SHALL come from the Spanish (Argentina) messages. This
includes the page shown for an address the app doesn't have, and its error pages.

#### Scenario: Pages declare Spanish
- **WHEN** the home page, the email step, the code step, My games and My account are opened
- **THEN** each declares its language as es-AR, and their main headings (`h1`) are "Amigo invisible", "¿Cuál es tu email?", "Escribí el código que te mandamos", "Mis juegos" and "Mi cuenta"

#### Scenario: Emails in Spanish
- **WHEN** the app sends a sign-in code
- **THEN** the email's subject starts with "Tu código para entrar: " and its body contains "Vence en 10 minutos."

#### Scenario: Page not found in Spanish
- **WHEN** a device opens an address the app doesn't have
- **THEN** the page declares es-AR, its main heading is "No encontramos esta página", and it has an "Ir al inicio" link to the home page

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
