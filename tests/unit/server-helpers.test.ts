// Server helpers (organizer-sign-in, task 1.5): the limits key, keyed hashes,
// the sign-in cookie, and the Auth client's reading of answers.
import { afterEach, describe, expect, it, vi } from "vitest";
import { AUTH_TIMEOUT_MS, createAuth } from "@/server/auth";
import { decodeSignIn, encodeSignIn } from "@/server/cookies";
import { limitsKey } from "@/server/env";
import { keyedHash, randomSecret, sha256 } from "@/server/keys";

describe("limits key", () => {
  const saved = process.env.LIMITS_KEY;
  afterEach(() => {
    process.env.LIMITS_KEY = saved;
  });

  it("is refused when missing", () => {
    delete process.env.LIMITS_KEY;
    expect(limitsKey()).toBeNull();
  });

  it("is refused when shorter than 32 bytes", () => {
    process.env.LIMITS_KEY = Buffer.alloc(31, 1).toString("base64url");
    expect(limitsKey()).toBeNull();
  });

  it("is read when 32 bytes or longer", () => {
    process.env.LIMITS_KEY = Buffer.alloc(32, 1).toString("base64url");
    expect(limitsKey()?.length).toBe(32);
  });
});

describe("hashes", () => {
  const key = Buffer.alloc(32, 7);

  it("keyed hashes depend on the key and the value", () => {
    expect(keyedHash(key, "ana@example.com")).toEqual(keyedHash(key, "ana@example.com"));
    expect(keyedHash(key, "ana@example.com")).not.toEqual(keyedHash(key, "bea@example.com"));
    expect(keyedHash(Buffer.alloc(32, 8), "ana@example.com")).not.toEqual(keyedHash(key, "ana@example.com"));
    expect(keyedHash(key, "ana@example.com")).toHaveLength(32);
  });

  it("random secrets are 32 bytes and differ", () => {
    const a = randomSecret();
    expect(Buffer.from(a, "base64url")).toHaveLength(32);
    expect(a).not.toBe(randomSecret());
    expect(sha256(a)).toHaveLength(32);
  });
});

describe("sign-in cookie", () => {
  it("round-trips the email, the step and the sign-in value", () => {
    const signIn = { email: "ana@example.com", step: "code" as const, value: randomSecret() };
    expect(decodeSignIn(encodeSignIn(signIn))).toEqual(signIn);
  });

  it("reads anything malformed as no cookie", () => {
    for (const raw of [undefined, "", "not-base64-json", Buffer.from('["a","later",null]').toString("base64url"), "x".repeat(2000)]) {
      expect(decodeSignIn(raw), String(raw).slice(0, 20)).toBeNull();
    }
  });
});

describe("Auth client", () => {
  const fake = (respond: () => Promise<Response>) => vi.fn<typeof fetch>(() => respond());
  const auth = (f: typeof fetch) => createAuth({ url: "http://auth.test", key: "secret", fetch: f, timeoutMs: 50 });

  it("sends the secret key and reads Auth's error code", async () => {
    const f = fake(async () => new Response(JSON.stringify({ code: 403, error_code: "otp_expired" }), { status: 403 }));
    const answer = await auth(f).verifyCode("ana@example.com", "123456");
    expect(answer).toEqual({ kind: "answer", status: 403, errorCode: "otp_expired", body: { code: 403, error_code: "otp_expired" } });
    const [url, init] = f.mock.calls[0]!;
    expect(url).toBe("http://auth.test/auth/v1/verify");
    expect(new Headers(init?.headers).get("apikey")).toBe("secret");
    expect(JSON.parse(String(init?.body))).toEqual({ type: "email", email: "ana@example.com", token: "123456" });
  });

  it("creates users confirmed and sends codes without creating users", async () => {
    const f = fake(async () => new Response("{}", { status: 200 }));
    await auth(f).createUser("ana@example.com");
    await auth(f).sendCode("ana@example.com");
    expect(JSON.parse(String(f.mock.calls[0]![1]?.body))).toEqual({ email: "ana@example.com", email_confirm: true });
    expect(JSON.parse(String(f.mock.calls[1]![1]?.body))).toEqual({ email: "ana@example.com", create_user: false });
  });

  it("tells a timeout from a network error", async () => {
    const slow = fake(() => new Promise<Response>((_, reject) => setTimeout(() => reject(Object.assign(new Error("t"), { name: "TimeoutError" })), 5)));
    expect(await auth(slow).sendCode("ana@example.com")).toEqual({ kind: "timeout" });
    const down = fake(() => Promise.reject(new TypeError("fetch failed")));
    expect(await auth(down).sendCode("ana@example.com")).toEqual({ kind: "network" });
  });

  it("tells Auth that can't be reached (nothing sent) from a connection lost after sending", async () => {
    const { createServer } = await import("node:net");
    // A port nothing listens on any more, and a host that can't exist: the request never leaves.
    const free = createServer();
    await new Promise<void>((resolve) => free.listen(0, "127.0.0.1", resolve));
    const freePort = (free.address() as { port: number }).port;
    await new Promise((resolve) => free.close(resolve));
    const closed = createAuth({ url: `http://127.0.0.1:${freePort}`, key: "secret", timeoutMs: 2000 });
    expect(await closed.sendCode("ana@example.com")).toEqual({ kind: "unreached" });
    const nowhere = createAuth({ url: "http://auth.invalid", key: "secret", timeoutMs: 2000 });
    expect(await nowhere.sendCode("ana@example.com")).toEqual({ kind: "unreached" });
    // A server that reads the request, then drops the connection: it may have acted on it.
    const server = createServer((socket) => socket.once("data", () => socket.destroy()));
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as { port: number };
    const dropped = createAuth({ url: `http://127.0.0.1:${port}`, key: "secret", timeoutMs: 2000 });
    expect(await dropped.sendCode("ana@example.com")).toEqual({ kind: "network" });
    server.close();
  });

  it("waits 10 seconds for Auth by default", () => {
    expect(AUTH_TIMEOUT_MS).toBe(10_000);
  });

  it("reads a body that isn't JSON by its status", async () => {
    const f = fake(async () => new Response("<html>bad gateway</html>", { status: 502 }));
    expect(await auth(f).verifyCode("ana@example.com", "123456")).toEqual({ kind: "answer", status: 502, errorCode: null, body: {} });
  });
});
