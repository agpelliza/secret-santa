// The end-to-end `test`: before each test it empties the limit counters (tests share one
// database, and the daily limits count across the app), and gives the test a network
// address of its own, sent as X-Real-IP.
import { test as base } from "@playwright/test";
import { db, freshAddress } from "./e2e";

export const test = base.extend<{ address: string }>({
  address: [
    async ({ context }, use) => {
      await db()`delete from app.code_events`;
      const address = freshAddress();
      await context.setExtraHTTPHeaders({ "X-Real-IP": address });
      await use(address);
    },
    { auto: true },
  ],
});

export { expect } from "@playwright/test";
