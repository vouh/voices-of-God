# Voices of God

Four-week tracker for **Category 1** (personal spiritual growth) and **Category 2** (building the ministry). Next.js + Supabase Auth + Prisma + Resend.

> This is a **new** standalone project (not Kelmon). The GitHub repo starts empty until this app is pushed.

## Setup

1. Create a **new** Supabase project.
2. Copy `.env.example` → `.env.local` and fill in Supabase + Resend values.
3. In Supabase Auth → URL configuration, add:
   - `http://localhost:3000/auth/callback`
   - `https://YOUR_VERCEL_DOMAIN/auth/callback`
4. Install, push schema, seed, run:

```bash
npm install
npx prisma db push
npm run db:seed
npm run dev
```

5. `ADMIN_EMAILS` should include `peterkelvinkibiru1532@gmail.com` (see `.env.example`).

### Seeded admin

Seed creates the admin account with a temporary password and forces a stronger password on first login:

- Email: `peterkelvinkibiru1532@gmail.com`
- Temp password: `VoicesTemp!2026` (change immediately after login)

### Password reset

`/forgot-password` generates a Supabase recovery link and emails it with **Resend** (same Resend setup as reminders).

## Cron workers (Supabase only — not Vercel)

Vercel Hobby rejects crons that run more than once per day. All jobs run from **Supabase pg_cron**:

| Path | Schedule | Purpose |
|------|----------|---------|
| `/api/cron/reminders` | every minute | Combined reminder emails (`docs/REMINDERS.md`) |
| `/api/cron/keepalive` | 06:00 & 18:00 UTC | Keeps free Supabase from pausing |

Both require `Authorization: Bearer $CRON_SECRET`. Setup: run `supabase/cron-reminders.sql` in the Supabase SQL Editor after deploy (set site URL + `CRON_SECRET` in the file first).

`vercel.json` has **no** crons.

## Deploy

- Import this repo as its own Vercel project.
- Add the same env vars; set `CRON_SECRET` and `NEXT_PUBLIC_SITE_URL`.
- After the first production deploy, run `supabase/cron-reminders.sql` in the Supabase SQL Editor.
