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

## Cron workers

| Path | Schedule | Purpose |
|------|----------|---------|
| `/api/cron/reminders` | every minute | Task reminder emails |
| `/api/cron/keepalive` | every 12 hours | Touches Postgres so Supabase does not pause a stagnant free project |

Both require `Authorization: Bearer $CRON_SECRET`.

## Deploy

- Import this repo as its own Vercel project.
- Add the same env vars; set `CRON_SECRET` and `NEXT_PUBLIC_SITE_URL`.
- On Hobby, minute crons may be limited — keep-alive still runs twice daily.
