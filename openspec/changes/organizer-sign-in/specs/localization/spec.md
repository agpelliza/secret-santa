## Purpose

Sets the language people see in the app and its emails, and makes dates, money and
plural forms follow it. Spanish (Argentina) comes first; English comes later.

## ADDED Requirements

### Requirement: Spanish (Argentina)
Every page and every email SHALL be in Spanish as spoken in Argentina, using *vos*,
and every page SHALL declare its language as `es-AR`, so screen readers pronounce
it correctly.

#### Scenario: Pages declare Spanish
- **WHEN** any page of the app is opened
- **THEN** the page declares its language as es-AR and its text is in Spanish

#### Scenario: Emails in Spanish
- **WHEN** the app sends a sign-in code
- **THEN** the email's subject and body are in Spanish
