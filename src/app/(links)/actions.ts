"use server";

import { redirect, RedirectType } from "next/navigation";
import { textIn } from "@/domain/game-form";
import { thisDevice } from "@/server/device";
import { useLink } from "@/server/links";
import { orFailed } from "@/server/or-failed";
import { currentAccount } from "@/server/session";

export type ConfirmState = { notice: "failed" | "noCookies" | null };

/** "Sí, soy yo": ties the link to this device and opens the person's page. */
export async function confirm(_previous: ConfirmState, form: FormData): Promise<ConfirmState> {
  const token = textIn(form, "link");
  return orFailed<ConfirmState>("links: confirming", { notice: "failed" }, async () => {
    const device = await thisDevice();
    // A browser that keeps no cookies couldn't come back, so the link is left unused.
    if (!device) return { notice: "noCookies" };
    const member = await useLink(token, device, await currentAccount());
    // Replacing leaves the link out of the browser's history. If it can't be used, its own page says why.
    redirect(member ? `/play/${member}?joined` : `/join/${encodeURIComponent(token)}`, RedirectType.replace);
  });
}
