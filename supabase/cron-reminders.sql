-- Voices of God — run reminder + keepalive jobs from Supabase (pg_cron + pg_net).
-- Do NOT use Vercel Cron for these (Hobby plan only allows once-per-day jobs).
-- See docs/REMINDERS.md.
--
-- Run ONCE in Supabase → SQL Editor after the site is live.
-- Replace the two values in step 2 first:
--   SITE_URL     live site, no trailing slash, e.g. https://voicesofgod.vercel.app
--   CRON_SECRET  same value as CRON_SECRET in Vercel env vars

-- 1. Extensions
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- 2. Store URL + secret in Vault (edit these two lines before running)
select vault.create_secret('https://YOUR-SITE.vercel.app', 'vog_site_url');
select vault.create_secret('PASTE_CRON_SECRET_HERE', 'vog_cron_secret');

-- 3. Every minute → /api/cron/reminders (app decides if anything is due)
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

-- 4. Twice a day → /api/cron/keepalive (keeps free Supabase from pausing)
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


-- ───────────── Useful afterwards ─────────────
-- select jobid, jobname, schedule, active from cron.job;
-- select status, return_message, start_time from cron.job_run_details order by start_time desc limit 10;
-- select cron.unschedule('voices-of-god-reminders');
-- select cron.unschedule('voices-of-god-keepalive');
