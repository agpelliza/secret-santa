"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { expired, SESSION_COOKIE, SIGN_IN_COOKIE } from "@/server/cookies";
import { withAccount } from "@/server/db";
import { sha256 } from "@/server/keys";
import { currentAccount } from "@/server/session";

export type SignOutState = { failed: boolean };

/**
 * "Cerrar sesión" (this device) or, confirmed, "Cerrar sesión en todos los dispositivos".
 * The cookie is deleted only after the rows, so a device never looks signed out while
 * one of its sessions still works.
 */
export async function signOut(_previous: SignOutState, form: FormData): Promise<SignOutState> {
  const everywhere = form.get("devices") === "all";
  const jar = await cookies();
  const secret = jar.get(SESSION_COOKIE)?.value;
  try {
    const accountId = secret ? await currentAccount() : null;
    if (accountId) {
      await withAccount(accountId, async (tx) => {
        if (everywhere) {
          await tx`delete from app.sessions where account_id = ${accountId}::uuid`;
        } else {
          const [row] = await tx`select app.session_id(${sha256(secret!)}::bytea) as id`;
          await tx`delete from app.sessions where id = ${row!.id}::uuid`;
        }
      });
    }
  } catch (error) {
    console.error("sign-out failed:", error);
    return { failed: true };
  }
  jar.set(SESSION_COOKIE, "", expired());
  jar.set(SIGN_IN_COOKIE, "", expired());
  redirect("/");
}
