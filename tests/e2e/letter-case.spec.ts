import { expect, test } from "@playwright/test";
import { askForCode, db, freshAddress, freshEmail, moveTimeBack, typeCode } from "../support/e2e";

test("[accounts/ask-for-a-sign-in-code#same-account-whatever-the-letter-case]", async ({ browser }) => {
  const email = freshEmail("ana");
  const shouted = ` ${email.replace(/^a/, "A").replace("example.com", "Example.COM")} `;

  const first = await browser.newContext({ extraHTTPHeaders: { "X-Real-IP": freshAddress() } });
  const one = await first.newPage();
  await typeCode(one, await askForCode(one, email));
  await expect(one).toHaveURL(/\/games$/);

  const second = await browser.newContext({ extraHTTPHeaders: { "X-Real-IP": freshAddress() } });
  const two = await second.newPage();
  await moveTimeBack(email, 61);
  await two.waitForTimeout(1100);
  await typeCode(two, await askForCode(two, shouted));
  await expect(two).toHaveURL(/\/games$/);

  const accounts = await db()`select id from app.accounts where email = ${email}`;
  expect(accounts).toHaveLength(1);
  const sessions = await db()`select distinct account_id from app.sessions where account_id = ${accounts[0]!.id}::uuid`;
  expect(sessions).toHaveLength(1);

  await two.goto("/account");
  await expect(two.getByRole("heading", { level: 1 })).toHaveText("Mi cuenta");
  await expect(two.getByText(email, { exact: true })).toBeVisible();
  await Promise.all([first.close(), second.close()]);
});
