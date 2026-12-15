// The app's database role and row-level security (organizer-sign-in, task 1.4).
// See the design: the server connects as `app`, which owns nothing, can't bypass
// row-level security, and reaches codes and counters only through definer functions.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin, asAccount, asApp, unique } from "../support/db";

const pg = admin();
const app = asApp();
const a = { id: randomUUID(), user: randomUUID(), email: `role-a-${unique()}@example.com` };
const b = { id: randomUUID(), user: randomUUID(), email: `role-b-${unique()}@example.com` };

beforeAll(async () => {
  await pg`insert into app.accounts (id, auth_user_id, email) values
    (${a.id}::uuid, ${a.user}::uuid, ${a.email}), (${b.id}::uuid, ${b.user}::uuid, ${b.email})`;
  await pg`insert into app.sessions (secret_hash, account_id) values
    (gen_random_bytes(32), ${a.id}::uuid), (gen_random_bytes(32), ${b.id}::uuid)`;
});

afterAll(async () => {
  await pg`delete from app.accounts where id in (${a.id}::uuid, ${b.id}::uuid)`;
  await Promise.all([pg.end(), app.end()]);
});

describe("the app role", () => {
  it("can log in", async () => {
    const [row] = await app`select current_user as name`;
    expect(row?.name).toBe("app");
  });

  it("is not a superuser, can't bypass row-level security and can't create roles", async () => {
    const [role] = await pg`select rolsuper, rolbypassrls, rolcreaterole, rolcreatedb from pg_roles where rolname = 'app'`;
    expect(role).toEqual({ rolsuper: false, rolbypassrls: false, rolcreaterole: false, rolcreatedb: false });
  });

  it("owns nothing in the app schema", async () => {
    const owned = await pg`select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'app' and pg_get_userbyid(c.relowner) = 'app'`;
    expect(owned).toHaveLength(0);
  });

  it("has row-level security on every table of the app schema", async () => {
    const tables = await pg`select c.relname, c.relrowsecurity, c.relforcerowsecurity from pg_class c
      join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'app' and c.relkind = 'r' order by 1`;
    expect(tables.map((t) => t.relname)).toEqual(["accounts", "code_events", "codes", "sessions"]);
    for (const t of tables) expect(t.relrowsecurity, t.relname).toBe(true);
  });

  it("can't read codes, counters or Supabase's users directly", async () => {
    for (const table of ["app.codes", "app.code_events", "auth.users"]) {
      await expect(app.unsafe(`select 1 from ${table} limit 1`), table).rejects.toThrow(/permission denied/);
    }
  });

  it("can't create accounts or sessions directly", async () => {
    await expect(app`insert into app.accounts (auth_user_id, email) values (gen_random_uuid(), 'x@example.com')`).rejects.toThrow(/permission denied/);
    await expect(app`insert into app.sessions (secret_hash, account_id) values ('\\x00'::bytea, ${a.id}::uuid)`).rejects.toThrow(/permission denied/);
  });
});

describe("row-level security", () => {
  it("shows an account only its own row", async () => {
    const rows = await asAccount(app, a.id, (tx) => tx`select id from app.accounts`);
    expect(rows.map((r) => r.id)).toEqual([a.id]);
  });

  it("shows no account when nobody is signed in", async () => {
    const rows = await asAccount(app, null, (tx) => tx`select id from app.accounts`);
    expect(rows).toHaveLength(0);
  });

  it("lets an account delete only its own sessions", async () => {
    const deleted = await asAccount(app, a.id, (tx) => tx`delete from app.sessions returning account_id`);
    expect(deleted.map((r) => r.account_id)).toEqual([a.id]);
    const [left] = await pg`select count(*)::int as n from app.sessions where account_id = ${b.id}::uuid`;
    expect(left?.n).toBe(1);
  });

  it("never shows session secrets, even an account's own", async () => {
    await expect(asAccount(app, b.id, (tx) => tx`select secret_hash from app.sessions`)).rejects.toThrow(/permission denied/);
  });
});
