-- Postgres lets PUBLIC run every new function. The earlier per-schema default
-- ("alter default privileges in schema app revoke ... from public") can't remove that:
-- schema defaults only add to the global ones. So this takes PUBLIC's right away from
-- every function in the schema; `app` keeps the grants each migration gave it.
-- A later migration that adds a function must revoke it too: tests/db/role.test.ts
-- fails if PUBLIC can run any function in the schema.
revoke execute on all functions in schema app from public;
