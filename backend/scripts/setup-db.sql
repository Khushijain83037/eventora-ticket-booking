-- One-time local database setup. Run as the postgres superuser, either
--   npm run db:setup              (reads the app password from .env)
-- or
--   psql -U postgres -f scripts/setup-db.sql   (asks for it)
-- Nothing secret is stored in this file. Safe to run again: it only resets
-- the app role's password to the given one and creates what is missing.

\set ON_ERROR_STOP on
\getenv app_password TICKETING_APP_PASSWORD
\if :{?app_password}
\else
  \prompt 'Password for the ticketing_app role: ' app_password
\endif

SELECT NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ticketing_app') AS need_role \gset
\if :need_role
  -- CREATEDB lets Prisma create its temporary shadow database during `prisma migrate dev`.
  CREATE ROLE ticketing_app LOGIN PASSWORD :'app_password' CREATEDB;
\else
  ALTER ROLE ticketing_app WITH LOGIN PASSWORD :'app_password';
\endif

SELECT NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'ticketing') AS need_db \gset
\if :need_db
  CREATE DATABASE ticketing OWNER ticketing_app;
\endif

SELECT NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'ticketing_test') AS need_test_db \gset
\if :need_test_db
  CREATE DATABASE ticketing_test OWNER ticketing_app;
\endif

\echo 'Databases ticketing and ticketing_test are ready for ticketing_app.'
