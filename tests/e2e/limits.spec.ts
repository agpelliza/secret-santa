import { expect, test } from "../support/test";
import { askForCode, db, emailKey, freshEmail, mailCount, mailsTo, moveTimeBack, pastRequests, typeCode } from "../support/e2e";


async function askOnEmailStep(page: import("@playwright/test").Page, email: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Mandame el código" }).click();
}

test("[accounts/limits-on-sign-in-codes#too-soon-for-another-code]", async ({ page }) => {
  const email = freshEmail("too-soon");
  await askForCode(page, email);
  const before = (await mailsTo(email)).length;
  await page.waitForTimeout(1100);
  await page.getByRole("button", { name: "Mandame otro código" }).click();
  await expect(page.getByText("Esperá un minuto para pedir otro código.")).toBeVisible();
  expect((await mailsTo(email)).length).toBe(before);
});

test("[accounts/limits-on-sign-in-codes#too-many-codes-for-one-email]", async ({ page }) => {
  const email = freshEmail("five-an-hour");
  await pastRequests([600, 1200, 1800, 2400, 3000].map((secondsAgo) => ({ kind: "sent" as const, email, secondsAgo })));
  const before = await mailCount();
  await askOnEmailStep(page, email);
  await expect(page.getByText("Ya pediste varios códigos. Probá de nuevo en una hora.")).toBeVisible();
  expect(await mailCount()).toBe(before);
});

test("[accounts/ask-for-a-sign-in-code#another-code-refused]", async ({ page }) => {
  const email = freshEmail("refused");
  const code = await askForCode(page, email);
  await typeCode(page, code === "000000" ? "111111" : "000000");
  await page.waitForTimeout(1100);
  await page.getByRole("button", { name: "Mandame otro código" }).click();
  await expect(page.getByText("Esperá un minuto para pedir otro código.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Escribí el código que te mandamos");
  await typeCode(page, code === "000000" ? "222222" : "999999");
  await expect(page.getByText("Ese código no es correcto. Te quedan 3 intentos.")).toBeVisible();
  await typeCode(page, code);
  await expect(page).toHaveURL(/\/games$/);
});

const busyNetwork = "Hubo muchos intentos desde esta conexión. Probá de nuevo en una hora.";

test("[accounts/limits-on-sign-in-codes#too-many-requests-from-one-network]", async ({ page, address }) => {
  await pastRequests(Array.from({ length: 20 }, (_, i) => ({
    kind: i % 2 ? ("refused" as const) : ("sent" as const),
    email: freshEmail(`net-${i}`),
    network: address,
    secondsAgo: 60 + i * 60,
  })));
  const before = await mailCount();
  await askOnEmailStep(page, freshEmail("net-21"));
  await expect(page.getByText(busyNetwork)).toBeVisible();
  expect(await mailCount()).toBe(before);
});

test("[accounts/limits-on-sign-in-codes#ipv6-addresses-in-one-block]", async ({ page, context }) => {
  await context.setExtraHTTPHeaders({ "X-Real-IP": "2001:db8:abcd:12::77" });
  // Twenty earlier requests from other addresses in the same /64 block.
  await pastRequests(Array.from({ length: 20 }, (_, i) => ({
    kind: "sent" as const,
    email: freshEmail(`v6-${i}`),
    network: "2001:db8:abcd:12::/64",
    secondsAgo: 60 + i * 60,
  })));
  const before = await mailCount();
  await askOnEmailStep(page, freshEmail("v6-21"));
  await expect(page.getByText(busyNetwork)).toBeVisible();
  expect(await mailCount()).toBe(before);
});

test("[accounts/limits-on-sign-in-codes#too-many-wrong-codes-from-one-network]", async ({ page, address }) => {
  const email = freshEmail("net-checks");
  const code = await askForCode(page, email);
  // 30 failed checks from this address: wrong, expired, used up or with no code.
  await pastRequests(Array.from({ length: 30 }, (_, i) => ({ kind: "failed_check" as const, network: address, secondsAgo: 30 + i * 60 })));
  await typeCode(page, code);
  await expect(page.getByText(busyNetwork)).toBeVisible();
  const [row] = await db()`select tries_used from app.codes where email_key = ${emailKey(email)}::bytea`;
  expect(row?.tries_used).toBe(0);
});

test("[accounts/limits-on-sign-in-codes#code-request-after-many-failed-checks]", async ({ page, address }) => {
  await pastRequests(Array.from({ length: 30 }, (_, i) => ({ kind: "failed_check" as const, network: address, secondsAgo: 30 + i * 60 })));
  const before = await mailCount();
  await askOnEmailStep(page, freshEmail("after-checks"));
  await expect(page.getByText(busyNetwork)).toBeVisible();
  expect(await mailCount()).toBe(before);
});

const busyDay = "Hoy se mandaron muchos códigos. Probá de nuevo más tarde.";

/** Earlier code emails across the app, to other emails, each from its own network. */
const sentToday = (count: number, hadAccount: boolean) =>
  pastRequests(Array.from({ length: count }, (_, i) => ({
    kind: "sent" as const,
    email: freshEmail(`day-${i}`),
    network: `10.254.${Math.floor(i / 200)}.${i % 200}`,
    hadAccount,
    secondsAgo: 3600 + i * 600,
  })));

test("[accounts/limits-on-sign-in-codes#new-emails-daily-share-used-up]", async ({ page }) => {
  await sentToday(20, false);
  const before = await mailCount();
  await askOnEmailStep(page, freshEmail("new-today"));
  await expect(page.getByText(busyDay)).toBeVisible();
  expect(await mailCount()).toBe(before);
});

test("[accounts/limits-on-sign-in-codes#existing-accounts-keep-their-share]", async ({ page, browser }) => {
  const email = freshEmail("has-account");
  const earlier = await browser.newContext({ extraHTTPHeaders: { "X-Real-IP": "10.253.0.1" } });
  const first = await earlier.newPage();
  await typeCode(first, await askForCode(first, email));
  await expect(first).toHaveURL(/\/games$/);
  await earlier.close();
  await moveTimeBack(email, 61);

  await sentToday(20, false);
  await page.waitForTimeout(1100);
  const code = await askForCode(page, email);
  expect(code).toMatch(/^\d{6}$/);
});

test("[accounts/limits-on-sign-in-codes#daily-email-budget-used-up]", async ({ page }) => {
  const email = freshEmail("budget");
  await db()`insert into app.accounts (auth_user_id, email) values (gen_random_uuid(), ${email})`;
  await sentToday(30, true);
  const before = await mailCount();
  await askOnEmailStep(page, email);
  await expect(page.getByText(busyDay)).toBeVisible();
  expect(await mailCount()).toBe(before);
});
