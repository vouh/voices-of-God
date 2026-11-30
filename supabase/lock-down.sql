-- Voices of God — block direct access to app data through Supabase's public API.
--
-- Why: the Supabase "anon" key is public (every visitor's browser has it, it's needed for
-- login). Without Row Level Security, anyone could call https://<project>.supabase.co/rest/v1/
-- with that key and read profiles, answers and progress of every member.
--
-- What this does: turns on RLS for every table in the public schema with NO policies, so the
-- anon and authenticated roles can read/write nothing. The app is unaffected: it reaches the
-- database from the server through Prisma as the table owner, which RLS does not restrict.
--
-- HOW TO RUN: Supabase → SQL Editor → New query → paste this file → Run.
-- Safe to run again. Re-run it after adding new tables.

do $$
declare
  t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end $$;

-- Also remove any direct table privileges the public API roles may have.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;

-- Check: every row should say true.
select tablename, rowsecurity as rls_on from pg_tables where schemaname = 'public' order by tablename;
