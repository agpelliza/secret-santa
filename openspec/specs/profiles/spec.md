# profiles Specification

## Purpose
TBD - created by archiving change profiles-and-exclusions. Update Purpose after archive.

## Requirements

### Requirement: Write a profile
Everyone who plays SHALL be able to write a text about themselves in a game, change it and
clear it, from "Tu perfil". The page where it is written SHALL say that everyone in the game
can read it. The text SHALL keep its line breaks. Characters are counted as Unicode code
points, as in names. Before saving, the app SHALL clean the text, in this order:

1. Unicode's control and format characters are deleted, except white space and those that are
   part of an emoji in Unicode's own list, such as a family or a flag.
2. White space at the end of each line, and empty lines at the start and the end, are deleted.
3. Two or more empty lines in a row become one.

The result SHALL have at most 1,000 characters, a line break counting as one. If nothing is
left, the person has no text. If it is changed in two tabs, the last one saved SHALL stay.

#### Scenario: Write it
- **WHEN** Juan opens "Tu perfil" from his page, taps "Escribir sobre vos", writes "Me gusta la jardinería.", a line break and "Remera talle M.", and taps "Guardar"
- **THEN** "Tu perfil" shows both lines, one under the other, and "Guardamos tu perfil."

#### Scenario: The organizer writes theirs
- **WHEN** Ana, who plays in the game she organizes, opens "Tu perfil" from the game's page, writes a text and saves it
- **THEN** Juan, opening Ana's name on his page, reads it

#### Scenario: Change it and clear it
- **WHEN** Juan changes his text and saves it, and later deletes it all and saves again
- **THEN** the others read the new text after the first, and "Juan no escribió nada. Alguien cercano te puede dar ideas." after the second

#### Scenario: Cleaning the text
- **WHEN** Juan saves these lines: "Hola", four empty ones, "chau" followed by a zero-width space, a tab and three spaces, one with the emoji of a family of three and the flag of England, and an empty one
- **THEN** the app stores four lines: "Hola", an empty one, "chau", and the same two emoji

#### Scenario: Text too long
- **WHEN** Juan saves a text of 1,001 characters
- **THEN** the page shows "Escribí hasta 1.000 caracteres. Ahora hay 1.001." next to the field, with the text still in it, and the others still see the text from before

#### Scenario: Who will read it
- **WHEN** Juan opens the page to write his text, or a wish
- **THEN** each says "Lo ven todas las personas del juego." before the field

### Requirement: Add wishes
Everyone who plays SHALL be able to add wishes to their profile, change them and delete them.
A wish SHALL have a title of 1 to 80 characters and may have a detail of up to 300. In both,
control and format characters are deleted as in a person's text, each run of white space
becomes one space, and spaces around are deleted. A person SHALL have at most 20 wishes, shown
in the order they were added. If a wish was deleted in another tab while it was being changed,
saving it SHALL add it again, after the others, if the limit of 20 allows it, and deleting it
again SHALL be no error. Opening a wish that was deleted SHALL open "Tu perfil".

#### Scenario: Add a wish
- **WHEN** Juan taps "Agregar deseo" in "Tu perfil", writes "Un libro de cocina" and "Hasta $ 20.000", and taps "Guardar"
- **THEN** "Tu perfil" shows both after any wish he already had, and "Guardamos tu deseo."

#### Scenario: Add another after going back
- **WHEN** Juan adds a wish, goes back to the form with the browser's back button, and adds a different one
- **THEN** he has both wishes

#### Scenario: Only a title
- **WHEN** Juan adds a wish and leaves the detail empty
- **THEN** the wish is saved with its title alone

#### Scenario: Change a wish
- **WHEN** Juan taps "Editar" on a wish, changes its title and saves it
- **THEN** the wish has the new title, in the same place

#### Scenario: Delete a wish
- **WHEN** Juan opens a wish and taps "Borrar deseo"
- **THEN** "Tu perfil" no longer has it and says "Borramos el deseo."

#### Scenario: Wish without a title
- **WHEN** Juan writes a detail, and a title with nothing in it but spaces and two zero-width joiners, and taps "Guardar"
- **THEN** the page shows "Escribí qué te gustaría." next to the title, with the detail still in its field, and no wish is added

#### Scenario: Wish too long
- **WHEN** Juan saves a wish with a title of 81 characters and a detail of 301
- **THEN** the page shows "Usá hasta 80 caracteres." and "Usá hasta 300 caracteres." next to their fields, with what he typed still in them

#### Scenario: Too many wishes
- **WHEN** Juan has 20 wishes, and one more is sent from a tab he had open when he had 19
- **THEN** the page shows "Podés tener hasta 20 deseos. Borrá uno para agregar otro." with what he typed, and with 20 wishes "Tu perfil" doesn't offer "Agregar deseo"

#### Scenario: Deleted in another tab
- **WHEN** Juan has a wish open to change in one tab, deletes it in another, and then saves it in the first
- **THEN** the wish is there again, after his others, with what he typed

#### Scenario: Open a deleted wish
- **WHEN** Juan has "Tu perfil" open in two tabs, deletes a wish in one, and taps "Editar" on it in the other
- **THEN** "Tu perfil" opens without that wish, and with no error

#### Scenario: Deleted twice
- **WHEN** Juan has a wish open in two tabs, and taps "Borrar deseo" in both
- **THEN** both show "Tu perfil" without the wish and "Borramos el deseo."

### Requirement: See a person's profile
From the game's list, everyone in the game SHALL be able to open the page of each person who
plays, with their name as its main heading, their text and their wishes. One's own name SHALL
lead to "Tu perfil". For someone who wrote nothing, the page SHALL suggest asking someone close
to them. The lists SHALL NOT say who has written something and who hasn't. An organizer who
doesn't play SHALL have no profile, and SHALL read everyone else's. If they stop playing, what
they wrote SHALL no longer be shown, and SHALL be back if they play again. Opening the page of
someone who left the game or doesn't play SHALL open the list instead, up to date, and so
SHALL an organizer opening or saving their own profile when they don't play, with nothing saved.

#### Scenario: A participant opens someone's profile
- **WHEN** Vale has a text and two wishes, and Juan taps her name on his page
- **THEN** a page opens with "Vale" as its main heading, her text and both wishes, no way to change them, and a way back to his page

#### Scenario: The organizer opens someone's profile
- **WHEN** Ana taps Vale's name on the game's page
- **THEN** she sees the same, with a way back to the game's page

#### Scenario: Someone who wrote nothing
- **WHEN** Juan opens the page of Pedro, who hasn't written anything or hasn't joined
- **THEN** the page says "Pedro no escribió nada. Alguien cercano te puede dar ideas."

#### Scenario: Nothing is shown as pending
- **WHEN** Vale has written a profile and Pedro hasn't, and Juan opens his page and Ana the game's page
- **THEN** nothing on either page, nor in what the server sent for it, says who has written one

#### Scenario: An organizer who doesn't play
- **WHEN** Ana doesn't play, and Juan opens his page and Ana the game's page
- **THEN** Ana's name leads nowhere on either page, and the game's page doesn't offer "Tu perfil"

#### Scenario: Stop playing and play again
- **WHEN** Ana wrote a profile, stops playing, and later plays again
- **THEN** nobody can open her profile in between, and afterwards it is as she left it

#### Scenario: Someone who just left
- **WHEN** Juan has his page open, Ana removes Vale, and he then taps Vale's name
- **THEN** his page opens without Vale, and with no error

#### Scenario: Stop playing with the form open
- **WHEN** Ana is writing her text, turns off "Yo también participo" in another tab, and then taps "Guardar"
- **THEN** the game's page opens, and her text is as it was when she plays again

### Requirement: Text people write is shown as text
What people write SHALL be shown exactly as it was saved, and never as part of the page. In a
person's text and in a wish's detail, a web address SHALL be a link that opens in another
tab. A web address is "http://" or "https://", in any letter case, and everything after it up to the next white space. From its end are left out, one after another, any of
`. , ; : ! ? … " ' ” ’ » > *` and any `)`, `]` or `}` that has no opening one inside the address.
What remains SHALL be a valid address with a host. Anything else, and any address in a wish's
title, SHALL be plain text. The address SHALL be shown as it was typed.

#### Scenario: Markup in a profile
- **WHEN** Juan writes "<b>Hola</b> <script>alert(1)</script>" in his text and in a wish's title and detail
- **THEN** everyone sees those same characters each time, and nothing runs

#### Scenario: A web address
- **WHEN** Juan writes "Este: https://ejemplo.com/libro?id=1. Gracias" as a wish's detail
- **THEN** "https://ejemplo.com/libro?id=1" is a link to that address that opens in another tab, and the full stop and the rest are plain text

#### Scenario: Brackets and quotes around an address
- **WHEN** Juan writes "(mirá https://es.wikipedia.org/wiki/Rosa_(color)), “https://ejemplo.com/a” y <Https://ejemplo.com/b>…" in his text
- **THEN** the links are "https://es.wikipedia.org/wiki/Rosa_(color)", "https://ejemplo.com/a" and "Https://ejemplo.com/b", and the rest is plain text

#### Scenario: Not a web address
- **WHEN** Juan writes "javascript:alert(1) www.ejemplo.com http:// data:text/html,hola"
- **THEN** all of it is plain text, and so is "https://ejemplo.com" as a wish's title

#### Scenario: A long word
- **WHEN** a text, a wish's title and its detail each have a word of 80 letters, on a screen 320 px wide
- **THEN** they break inside the word and the page doesn't scroll sideways

### Requirement: Only yourself can write your profile
The app SHALL accept a change to a person's text or wishes only from the device that holds
that person's link or, for the organizer's, from the account that organizes the game,
whatever the request says. Only the people in a game and its organizer SHALL be able to read
its profiles. A device that lost its access SHALL get the answer for a link that doesn't work
(see the personal-links spec), and one that is signed out SHALL be taken to the sign-in page.

#### Scenario: Writing someone else's profile
- **WHEN** Juan's device sends requests to change Vale's text and to add, change and delete her wishes, and Ana, the organizer, sends the same
- **THEN** nothing of Vale's changes

#### Scenario: Reading another game's profiles
- **WHEN** Juan's device, and the account of someone who organizes another game, open the address of a person's page in a game that isn't theirs
- **THEN** Juan's gets "Este link no funciona" and the account "No encontramos esta página", with no name and no text in what the server sent

#### Scenario: Another game's person from one's own page
- **WHEN** Juan's device opens the address of a person's page in his own game, with the id of a person from another game in it
- **THEN** his own page opens, with nothing about that person in what the server sent

#### Scenario: One organizer with two games
- **WHEN** Ana organizes two games, and opens the address of a person's page in the first with the id of a person from the second
- **THEN** the first game's page opens

#### Scenario: Pages with a profile stay private
- **WHEN** Juan's device opens "Tu perfil", Vale's page and "Con quién no querés que te toque"
- **THEN** each answer says not to store it, not to index it, and to tell no other site the address he came from

#### Scenario: A device that was replaced
- **WHEN** Juan is writing his text, Ana makes a new link for him, and he then taps "Guardar"
- **THEN** the page shows "Este link no funciona", and his text isn't changed

#### Scenario: A signed-out organizer
- **WHEN** Ana is writing her text, her account is signed out from another device, and she then taps "Guardar"
- **THEN** she is taken to the sign-in page, and her text isn't changed

### Requirement: Failures with a profile
When the app fails while saving or deleting, or the connection drops before an answer
arrives, it SHALL show "Algo salió mal. Probá de nuevo en unos minutos." and keep what was
typed. Trying again SHALL NOT add a wish twice. Once a page has loaded, a button that saves
SHALL show that it is working and SHALL NOT send its form twice. When a page can't be
opened, the app SHALL show its error page, with a way to try again. No failure SHALL put what
people wrote in the log.

#### Scenario: Saving fails
- **WHEN** the app's database fails while Juan saves his text, saves a wish and deletes a wish
- **THEN** each time the page shows "Algo salió mal. Probá de nuevo en unos minutos." with what he typed, and what was saved before is unchanged

#### Scenario: The answer is lost while adding a wish
- **WHEN** Juan taps "Guardar" on a new wish, it is saved, the connection drops before the answer arrives, and he taps "Guardar" again
- **THEN** the page shows "Algo salió mal. Probá de nuevo en unos minutos." after the first, and he has that wish once after the second

#### Scenario: Pressing save twice
- **WHEN** Juan sends a new wish twice at the same moment
- **THEN** the button shows "Guardando…", and the wish is added once

#### Scenario: Opening a profile fails
- **WHEN** the app's database fails while Juan opens "Tu perfil" or Vale's page
- **THEN** the main heading is "Algo salió mal", and "Reintentar" opens the page once the database works again

#### Scenario: What the log says
- **WHEN** the app's database fails while Juan saves his text
- **THEN** the log says which step failed, and contains neither his text nor his name
