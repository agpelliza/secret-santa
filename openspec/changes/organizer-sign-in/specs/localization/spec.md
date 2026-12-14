## Purpose

Sets the language people see in the app and its emails, and makes dates, money and
plural forms follow it. Spanish (Argentina) comes first; English comes later.

## ADDED Requirements

### Requirement: Spanish (Argentina)
Every page and every email SHALL be in Spanish as spoken in Argentina, using *vos*.
Every page SHALL declare its language as `es-AR`, so screen readers pronounce it
correctly, and its text SHALL come from the Spanish (Argentina) messages.

#### Scenario: Pages declare Spanish
- **WHEN** the home page, the email step, the code step, My games and My account are opened
- **THEN** each declares its language as es-AR, and their headings are "Amigo invisible", "¿Cuál es tu email?", "Escribí el código que te mandamos", "Mis juegos" and "Mi cuenta"

#### Scenario: Emails in Spanish
- **WHEN** the app sends a sign-in code
- **THEN** the email's subject starts with "Tu código para entrar: " and its body contains "Vence en 10 minutos."
