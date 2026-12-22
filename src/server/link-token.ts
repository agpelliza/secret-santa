// The code in a link's address: the link's id and a check made with LINKS_KEY, 16 bytes
// each. The database holds only the id, so it alone is not enough to rebuild a link.
import { timingSafeEqual } from "node:crypto";
import { linksKey } from "./env";
import { keyedHash } from "./keys";

const check = (id: Buffer) => keyedHash(linksKey(), `link:${id.toString("hex")}`).subarray(0, 16);

/** A link's code, 43 characters. It is the same each time, so a link can be sent again. */
export function linkToken(linkId: string): string {
  const id = Buffer.from(linkId.replaceAll("-", ""), "hex");
  return Buffer.concat([id, check(id)]).toString("base64url");
}

/** The id in a link's code, or null if the code isn't one this server made. */
export function linkId(token: string): string | null {
  const bytes = Buffer.from(token, "base64url");
  // Decoding forgives cut and altered text, so the code must also be written exactly so.
  const written = bytes.length === 32 && bytes.toString("base64url") === token;
  const id = bytes.subarray(0, 16);
  // Made even for a malformed code, so a missing key shows as a failure and not as a bad link.
  const expected = check(id);
  if (!written || !timingSafeEqual(bytes.subarray(16), expected)) return null;
  return id.toString("hex").replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}
