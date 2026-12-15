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

// Sign-in codes (organizer-sign-in): Spanish template with the code in the subject,
// sent through the local email catcher with the app's sender name, and Auth's own
// limits raised above the app's so the app's limits are the ones tests exercise.
describe("supabase config for sign-in codes", () => {
  const email = parsed.config.auth.email;
  const templatePath = new URL("../../supabase/templates/code.html", import.meta.url);

  it("uses 6-digit codes", () => {
    expect(email.otp_length).toBe(6);
  });

  it("sends through the local email catcher as Amigo invisible", () => {
    expect(email.smtp.enabled).toBe(true);
    expect(email.smtp.host).toBe("supabase_inbucket_secret-santa");
    expect(email.smtp.port).toBe(1025);
    expect(email.smtp.sender_name).toBe("Amigo invisible");
  });

  it("puts the code in the subject of both code templates", () => {
    for (const name of ["magic_link", "confirmation"]) {
      expect(email.template[name].subject, name).toBe("Tu código para entrar: {{ .Token }}");
      expect(email.template[name].content_path, name).toBe("./supabase/templates/code.html");
    }
  });

  it("has a Spanish template with the code, its expiry and no link", () => {
    const html = readFileSync(templatePath, "utf8");
    expect(html).toContain("{{ .Token }}");
    expect(html).toContain("Vence en 10 minutos.");
    expect(html).toContain("Si no pediste este código, ignorá este email");
    expect(html).not.toMatch(/href=|\{\{ \.ConfirmationURL \}\}/);
  });

  it("raises Auth's own limits above the app's", () => {
    const limits = parsed.config.auth.rate_limit;
    for (const name of ["email_sent", "sign_in_sign_ups", "token_verifications"]) {
      expect(limits[name], name).toBeGreaterThanOrEqual(1000);
    }
  });
});
