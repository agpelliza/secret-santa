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
    expect(tables.map((t) => t.relname)).toEqual(["accounts", "choices", "code_events", "codes", "games", "links", "members", "profiles", "sessions", "suggestions", "wishes"]);
    for (const t of tables) expect(t.relrowsecurity, t.relname).toBe(true);
  });

  it("can't read codes, counters, profiles, wishes, choices or Supabase's users directly", async () => {
    for (const table of ["app.codes", "app.code_events", "app.profiles", "app.wishes", "app.choices", "auth.users"]) {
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

describe("reading an account's email", () => {
  it("shows a signed-in account only its own email, by any route `app` has", async () => {
    const own = await asAccount(app, a.id, (tx) => tx`select email from app.accounts`);
    expect(own.map((r) => r.email)).toEqual([a.email]);
    // No function `app` may run hands out an email for an account id.
    const [byFunction] = await pg`
      select count(*)::int as n from pg_proc p
      where p.pronamespace = 'app'::regnamespace and has_function_privilege('app', p.oid, 'execute')
        and p.prorettype = 'text'::regtype and 'uuid'::regtype = any(p.proargtypes::regtype[])`;
    expect(byFunction?.n).toBe(0);
  });
});

describe("who may run the app's functions", () => {
  // Functions the server calls as `app`. Everything else in the schema runs only inside them.
  const forApp = [
    "auth_user_id", "begin_code", "clean_up_accounts", "clean_up_games", "clean_up_sign_ins", "code_right", "code_used_up", "code_sent", "code_step", "deletion_date", "delete_wish", "draw", "end_auth_sessions", "give_back_try",
    "has_account", "open_link", "participant_game", "read_choice", "read_profile", "record_auth_user", "reveal", "save_about", "save_choice", "save_wish", "session_account", "session_id", "sign_in", "start_session", "take_try", "undo_code", "use_link",
  ];

  it("lets nobody but `app` run them, and `app` only those it calls", async () => {
    const rows = await pg`
      select p.proname as name,
             has_function_privilege('app', p.oid, 'execute') as app,
             exists (select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) x
                     where x.grantee = 0 and x.privilege_type = 'EXECUTE') as public
      from pg_proc p where p.pronamespace = 'app'::regnamespace order by 1`;
    expect(rows.filter((r) => r.public).map((r) => r.name)).toEqual([]);
    expect(rows.filter((r) => r.app).map((r) => r.name).sort()).toEqual([...forApp].sort());
  });
});
