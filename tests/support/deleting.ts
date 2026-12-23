// Helpers for tests about deleting a game by hand (data-retention).
import { expect, type Page } from "@playwright/test";
import { heading, open } from "./games";

export const SURE = "¿Borrar el juego?";
export const DELETED = "Borramos el juego.";
export const NOT_THERE = "Ese juego ya no está.";
/** The page that asks says this once the game is drawn. */
export const DRAW_TOO = "También se borra el sorteo: nadie va a poder ver a quién le regala.";

export const openDelete = (page: Page, game: string) => open(page, `/games/${game}/delete`, SURE);
export const confirmButton = (page: Page) => page.getByRole("button", { name: /Borrar el juego|Borrando…/ });
export const confirm = (page: Page) => confirmButton(page).click({ timeout: 5000 });

/** My games is open, and says what happened. */
export async function backAtMyGames(page: Page, notice: string) {
  await expect(heading(page)).toHaveText("Mis juegos");
  await expect(page.locator("main").getByRole(notice === DELETED ? "status" : "alert")).toHaveText(notice);
}
