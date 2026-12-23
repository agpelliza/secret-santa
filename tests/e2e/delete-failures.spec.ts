// What the organizer sees when deleting a game fails (data-retention, task 3.3).
import type { Page } from "@playwright/test";
import { expect, test } from "../support/test";
import { db, signedInDevice } from "../support/e2e";
import { cutOff, slowly, storedGames, submitTwice } from "../support/games";
import { backAtMyGames, confirm, confirmButton, DELETED, NOT_THERE, openDelete, SURE } from "../support/deleting";
import { drawn } from "../support/draw";
import { anasGame, calling, OOPS, without } from "../support/links";
import { idsOf, tablesWith } from "../support/retention";

const oops = (page: Page) => expect(page.locator("main").getByRole("alert")).toHaveText(OOPS);
/** The last thing that goes with a drawn game can't be deleted, after everything before it was. */
const halfway = {
  take: `create function secret.delete_test_fail() returns trigger language plpgsql as $$ begin raise exception 'broken'; end $$;
    create trigger delete_test_fail before delete on secret.pairs for each row execute function secret.delete_test_fail()`,
  back: "drop function secret.delete_test_fail() cascade",
};

for (const [what, fault] of [["halfway", halfway], ["checking who is signed in", calling("session_account(bytea)")]] as const) {
  test(`[data-retention/failures-when-deleting-a-game#deleting-fails] ${what}`, async ({ page, context }) => {
    const { accountId } = await signedInDevice(context);
    const { id } = await anasGame(accountId);
    await drawn(id, { Ana: "Juan", Juan: "Vale", Vale: "Ana" });
    const ids = await idsOf(db(), id);
    const where = await tablesWith(db(), ids);
    await openDelete(page, id);
    await without(fault, async () => {
      await confirm(page);
      await oops(page);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(SURE);
    });
    expect(await idsOf(db(), id)).toEqual(ids);
    expect(await tablesWith(db(), ids)).toEqual(where);
    // It works once the database does.
    await confirm(page);
    await backAtMyGames(page, DELETED);
  });
}

test("[data-retention/failures-when-deleting-a-game#the-answer-is-lost]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId);
  await openDelete(page, id);
  await cutOff(page, "after");
  await confirm(page);
  await oops(page);
  expect(await storedGames(accountId)).toHaveLength(0);
  await page.unroute("**/*");
  await confirm(page);
  await backAtMyGames(page, NOT_THERE);
});

test("[data-retention/failures-when-deleting-a-game#pressing-twice]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  await slowly(page);
  let sent = 0;
  page.on("request", (request) => { if (request.method() === "POST") sent++; });
  await openDelete(page, (await anasGame(accountId)).id);
  const button = confirmButton(page);
  await button.dblclick({ timeout: 5000 });
  await expect(button).toHaveText("Borrando…");
  await expect(button).toHaveAttribute("aria-busy", "true");
  await backAtMyGames(page, DELETED);
  await openDelete(page, (await anasGame(accountId)).id);
  await submitTwice(page);
  await backAtMyGames(page, DELETED);
  expect(sent).toBe(2);
});
