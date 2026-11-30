-- Voices of God — scheduled jobs, run by Supabase (pg_cron + pg_net). No GitHub Actions,
-- no Vercel Cron (the Vercel Hobby plan only allows once-a-day jobs).
--
--   voices-of-god-reminders  every minute   → GET /api/cron/reminders
--       The app checks "is a reminder time due right now?" (Nairobi time). Almost every
--       minute the answer is no and it does nothing. At a reminder time (e.g. 06:00) it
--       emails each member ONE combined reminder. See docs/REMINDERS.md.
--   voices-of-god-keepalive  06:00 & 18:00 UTC → GET /api/cron/keepalive
--       Light database read so the free Supabase project is never paused.
--
-- HOW TO RUN: Supabase → SQL Editor → New query → paste this whole file.
-- Replace PASTE_CRON_SECRET_HERE (one place, step 2) with the exact CRON_SECRET you set
-- in Vercel → Settings → Environment Variables. Then click Run.
-- Safe to run again: it updates the saved values and re-creates the jobs.

-- 1. Extensions (also under Database → Extensions)
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- 2. Live site URL + secret, stored encrypted in Supabase Vault (create or update)
do $$
declare
  site_url    text := 'https://voices-of-god-zsck.vercel.app';
  cron_secret text := 'PASTE_CRON_SECRET_HERE';
begin
  if cron_secret = 'PASTE_CRON_SECRET_HERE' then
    raise exception 'Replace PASTE_CRON_SECRET_HERE with your CRON_SECRET from Vercel first';
  end if;

  if exists (select 1 from vault.secrets where name = 'vog_site_url') then
    perform vault.update_secret((select id from vault.secrets where name = 'vog_site_url'), site_url);
  else
    perform vault.create_secret(site_url, 'vog_site_url');
  end if;

  if exists (select 1 from vault.secrets where name = 'vog_cron_secret') then
    perform vault.update_secret((select id from vault.secrets where name = 'vog_cron_secret'), cron_secret);
  else
    perform vault.create_secret(cron_secret, 'vog_cron_secret');
  end if;
end $$;

-- 3. Every minute → /api/cron/reminders (same name = the job is replaced, not duplicated)
select cron.schedule(
  'voices-of-god-reminders',
  '* * * * *',
  $$
  select net.http_get(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'vog_site_url')
           || '/api/cron/reminders',
    headers := jsonb_build_object(
      'Authorization',
      'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'vog_cron_secret')
    ),
    timeout_milliseconds := 55000
  );
  $$
);

-- 4. Twice a day → /api/cron/keepalive
select cron.schedule(
  'voices-of-god-keepalive',
  '0 6,18 * * *',
  $$
  select net.http_get(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'vog_site_url')
           || '/api/cron/keepalive',
    headers := jsonb_build_object(
      'Authorization',
      'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'vog_cron_secret')
    ),
    timeout_milliseconds := 30000
  );
  $$
);

-- 5. Make sure both jobs are switched on (in case one was paused earlier)
update cron.job set active = true where jobname in ('voices-of-god-reminders', 'voices-of-god-keepalive');


-- ───────────── Checking it works (run one at a time) ─────────────
-- Jobs:            select jobid, jobname, schedule, active from cron.job;
-- Did they run?    select jobid, status, return_message, start_time
--                  from cron.job_run_details order by start_time desc limit 10;
-- Site's answer:   select status_code, content, created
--                  from net._http_response order by created desc limit 10;
--                  200 + {"ok":true,...}  = working
--                  401 {"error":"Unauthorized"} = secret here ≠ CRON_SECRET in Vercel
-- Saved values:    select name, decrypted_secret from vault.decrypted_secrets where name like 'vog_%';
-- Pause:           select cron.alter_job(job_id := (select jobid from cron.job where jobname = 'voices-of-god-reminders'), active := false);
-- Remove:          select cron.unschedule('voices-of-god-reminders');
--                  select cron.unschedule('voices-of-god-keepalive');
