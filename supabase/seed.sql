-- Local only: a known password for the app's role. Production sets its own secret.
alter role app with password 'app-local-only';
