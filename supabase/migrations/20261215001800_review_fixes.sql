-- organizer-sign-in, code review fixes.

-- The account's email is read through row-level security (own row only), not a
-- definer function that would hand out any account's email.
drop function app.account_email(uuid);
