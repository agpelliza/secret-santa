// A fake Supabase Auth for tests of answers real Auth can't be made to give on demand.
import type { Auth, AuthAnswer } from "@/server/auth";

const ok = (body: Record<string, unknown> = {}): AuthAnswer => ({ kind: "answer", status: 200, errorCode: null, body });

export function fakeAuth(overrides: Partial<{ [K in keyof Auth]: (...args: Parameters<Auth[K]>) => AuthAnswer | Promise<AuthAnswer> }> = {}) {
  const calls: { name: keyof Auth; args: unknown[] }[] = [];
  const handler = (name: keyof Auth, fallback: () => AuthAnswer) =>
    async (...args: unknown[]) => {
      calls.push({ name, args });
      const override = overrides[name] as ((...a: unknown[]) => AuthAnswer | Promise<AuthAnswer>) | undefined;
      return override ? override(...args) : fallback();
    };
  const auth = {
    createUser: handler("createUser", () => ok({ id: crypto.randomUUID() })),
    deleteUser: handler("deleteUser", () => ok()),
    sendCode: handler("sendCode", () => ok()),
    verifyCode: handler("verifyCode", () => ok({ access_token: "fake-token" })),
    logout: handler("logout", () => ({ kind: "answer", status: 204, errorCode: null, body: {} })),
  } as unknown as Auth;
  return { auth, calls };
}

export const answer = (status: number, errorCode: string | null = null): AuthAnswer => ({ kind: "answer", status, errorCode, body: errorCode ? { error_code: errorCode } : {} });
