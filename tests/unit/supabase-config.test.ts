import { readFileSync } from "node:fs";
import ts from "typescript";
import { describe, expect, it } from "vitest";

// The committed Supabase config must match docs/technical-design.md: no public Data API,
// no sign-up through the public Auth API, no anonymous users.
const text = readFileSync(new URL("../../supabase/config.jsonc", import.meta.url), "utf8");
const parsed = ts.parseConfigFileTextToJson("config.jsonc", text);

describe("supabase config", () => {
  it("parses", () => {
    expect(parsed.error).toBeUndefined();
  });

  it("keeps the public Data API off", () => {
    expect(parsed.config.api.enabled).toBe(false);
  });

  it("allows no sign-up through the public Auth API", () => {
    expect(parsed.config.auth.enable_signup).toBe(false);
  });

  it("expires email codes after 10 minutes", () => {
    expect(parsed.config.auth.email.otp_expiry).toBe(600);
  });

  it("allows no anonymous sign-ins", () => {
    expect(parsed.config.auth.enable_anonymous_sign_ins).toBe(false);
  });
});
