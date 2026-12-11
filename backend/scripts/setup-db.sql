-- One-time local database setup. Run as the postgres superuser:
--   psql -U postgres -f scripts/setup-db.sql
-- psql will prompt for the passwords; nothing secret is stored in this file.

\prompt 'Password for the ticketing_app role: ' app_password

CREATE ROLE ticketing_app LOGIN PASSWORD :'app_password' CREATEDB;
-- CREATEDB lets Prisma create its temporary shadow database during `prisma migrate dev`.

CREATE DATABASE ticketing OWNER ticketing_app;
CREATE DATABASE ticketing_test OWNER ticketing_app;
