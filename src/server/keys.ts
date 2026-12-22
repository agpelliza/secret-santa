import { createHash, createHmac, randomBytes } from "node:crypto";

/** HMAC-SHA256 of a value with a server key, so a leaked table alone gives away neither emails, addresses nor links. */
export function keyedHash(key: Buffer, value: string): Buffer {
  return createHmac("sha256", key).update(value, "utf8").digest();
}

/** SHA-256, for secrets that are random already (session secrets, sign-in values). */
export function sha256(value: Buffer | string): Buffer {
  return createHash("sha256").update(value).digest();
}

/** 32 random bytes, as base64url. */
export function randomSecret(): string {
  return randomBytes(32).toString("base64url");
}
