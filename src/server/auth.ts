// Supabase Auth over HTTP, without its client library. Each call returns what Auth
// answered, or that it didn't; how an answer is read belongs to the caller.
import { supabaseSecretKey, supabaseUrl } from "./env";

export const AUTH_TIMEOUT_MS = 10_000;

export type AuthAnswer =
  | { kind: "answer"; status: number; errorCode: string | null; body: Record<string, unknown> }
  | { kind: "timeout" }
  // The connection broke after the request may have reached Auth.
  | { kind: "network" }
  // The request never left: Auth's address couldn't be found or connected to.
  | { kind: "unreached" };

/** An answer, for logs: its status and error code, never the request's email. */
export const describeAnswer = (a: AuthAnswer) => (a.kind === "answer" ? `HTTP ${a.status} ${a.errorCode ?? ""}`.trim() : a.kind);

/** Errors that happen before a request leaves: the address can't be found, reached or trusted. */
const BEFORE_SENDING = new Set([
  "ECONNREFUSED", "ENOTFOUND", "EAI_AGAIN", "EHOSTUNREACH", "ENETUNREACH", "UND_ERR_CONNECT_TIMEOUT",
  "CERT_HAS_EXPIRED", "DEPTH_ZERO_SELF_SIGNED_CERT", "SELF_SIGNED_CERT_IN_CHAIN", "UNABLE_TO_GET_ISSUER_CERT_LOCALLY",
  "UNABLE_TO_VERIFY_LEAF_SIGNATURE", "ERR_TLS_CERT_ALTNAME_INVALID",
]);

/** Whether fetch failed before the request was sent; anything else may have reached Auth. */
function neverSent(error: unknown): boolean {
  const cause = (error as { cause?: { code?: string; errors?: { code?: string }[] } }).cause;
  if (!cause) return false;
  if (cause.code && BEFORE_SENDING.has(cause.code)) return true;
  // Several addresses tried, all refused.
  return Array.isArray(cause.errors) && cause.errors.length > 0 && cause.errors.every((e) => !!e.code && BEFORE_SENDING.has(e.code));
}

export type AuthOptions = { url: string; key: string; fetch?: typeof fetch; timeoutMs?: number };

export function createAuth(options?: Partial<AuthOptions>) {
  const url = options?.url ?? supabaseUrl();
  const key = options?.key ?? supabaseSecretKey();
  const doFetch = options?.fetch ?? fetch;
  const timeoutMs = options?.timeoutMs ?? AUTH_TIMEOUT_MS;

  async function call(method: string, path: string, body?: unknown, bearer = key): Promise<AuthAnswer> {
    let res: Response;
    try {
      res = await doFetch(`${url}/auth/v1${path}`, {
        method,
        headers: { apikey: key, authorization: `Bearer ${bearer}`, "content-type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
        cache: "no-store",
      });
    } catch (error) {
      const name = (error as { name?: string }).name;
      if (name === "TimeoutError" || name === "AbortError") return { kind: "timeout" };
      return neverSent(error) ? { kind: "unreached" } : { kind: "network" };
    }
    let parsed: Record<string, unknown> = {};
    try {
      const text = await res.text();
      const json: unknown = text ? JSON.parse(text) : {};
      if (json && typeof json === "object") parsed = json as Record<string, unknown>;
    } catch {
      // Not JSON: the status alone says what happened.
    }
    const errorCode = typeof parsed.error_code === "string" ? parsed.error_code : null;
    return { kind: "answer", status: res.status, errorCode, body: parsed };
  }

  return {
    /** Creates the Auth user for an email with none; confirmed, so Auth sends sign-in codes. */
    createUser: (email: string) => call("POST", "/admin/users", { email, email_confirm: true }),
    deleteUser: (id: string) => call("DELETE", `/admin/users/${encodeURIComponent(id)}`),
    sendCode: (email: string) => call("POST", "/otp", { email, create_user: false }),
    verifyCode: (email: string, token: string) => call("POST", "/verify", { type: "email", email, token }),
    /** Ends the session Auth creates on a successful check; the app issues its own. */
    logout: (accessToken: string) => call("POST", "/logout?scope=global", undefined, accessToken),
  };
}

export type Auth = ReturnType<typeof createAuth>;
