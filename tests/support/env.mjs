// Writes .env.local for tests from the running local Supabase, with fresh LIMITS_KEY, LINKS_KEY
// and CRON_SECRET.
// Run after `supabase start` and `supabase db reset`. Lives under tests/, so the gate's
// red run carries it into main's code too.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import ts from "typescript";

const root = new URL("../../", import.meta.url);
const run = (cmd, args) => execFileSync(cmd, args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

function fail(message) {
  console.error(`tests/support/env.mjs: ${message}`);
  process.exit(1);
}

let status;
try {
  const out = run("npx", ["supabase", "status", "-o", "json"]);
  status = JSON.parse(out.slice(out.indexOf("{")));
} catch {
  fail("local Supabase isn't running. Start it with: npm run db:start");
}

// A running stack keeps the Auth settings it started with; `db reset` doesn't reload them.
const config = ts.parseConfigFileTextToJson("config.jsonc", readFileSync(new URL("supabase/config.jsonc", root), "utf8")).config;
const projectId = config.project_id;
const wanted = {
  GOTRUE_SMTP_SENDER_NAME: config.auth.email.smtp?.sender_name,
  // Supabase applies the email limit only with custom SMTP; without it (main's config,
  // in harness test's red run) Auth runs with its own value, so there is nothing to compare.
  GOTRUE_RATE_LIMIT_EMAIL_SENT: config.auth.email.smtp?.enabled ? String(config.auth.rate_limit.email_sent) : undefined,
  GOTRUE_MAILER_SUBJECTS_MAGIC_LINK: config.auth.email.template?.magic_link?.subject,
};
const running = Object.fromEntries(
  run("docker", ["inspect", `supabase_auth_${projectId}`, "--format", "{{range .Config.Env}}{{println .}}{{end}}"])
    .split("\n")
    .filter(Boolean)
    .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1)]),
);
for (const [name, value] of Object.entries(wanted)) {
  if (value !== undefined && running[name] !== value) {
    fail(`Supabase is running with old settings (${name}). Run: npm run db:stop, then start it again.`);
  }
}

const dbUrl = new URL(status.DB_URL);
const appUrl = new URL(status.DB_URL);
appUrl.username = "app";
appUrl.password = "app-local-only";

const env = {
  DATABASE_URL: appUrl.toString(),
  ADMIN_DATABASE_URL: dbUrl.toString(),
  SUPABASE_URL: status.API_URL,
  SUPABASE_SECRET_KEY: status.SECRET_KEY,
  MAILPIT_URL: status.MAILPIT_URL,
  LIMITS_KEY: randomBytes(32).toString("base64url"),
  LINKS_KEY: randomBytes(32).toString("base64url"),
  CRON_SECRET: randomBytes(32).toString("base64url"),
  TRUST_PROXY_HEADERS: "1",
};
writeFileSync(
  new URL(".env.local", root),
  "# Written by tests/support/env.mjs for local Supabase. Not for production.\n" +
    Object.entries(env).map(([k, v]) => `${k}=${v}`).join("\n") + "\n",
);
console.log("tests/support/env.mjs: wrote .env.local");
