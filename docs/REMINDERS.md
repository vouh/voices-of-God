# Voices of God — tracks, meetings & reminders

All times are **Africa/Nairobi (EAT, UTC+3)**. Everything below can be changed by the admin at **`/admin`** — no code changes needed.

## Who is the admin

- `peterkelvinkibiru1532@gmail.com` is the only admin for now (built in; seeded by `npm run db:seed`).
- More admins can be added with the `ADMIN_EMAILS` env var (comma-separated).
- The admin sees an **Admin** button on their dashboard.

## Tracks

There is no "join a track" step. **Every member is enrolled in both tracks** automatically the first time they open their dashboard:

| Track | What it is |
|---|---|
| **Category 1 · Personal Spiritual Growth** | Daily habits (morning prayer, Bible reading, worship, evening prayer) + one activity per day of the week + weekly group sessions |
| **Category 2 · Building Voices of God** | Weekly checkpoints for building the ministry + 3 group meetings per week |

### Program window and weeks

Everyone shares one start and end date: **Mon 2026-11-30 → Wed 2026-12-30** (one month).

Weeks run **Monday → Sunday**:

| Week | Dates | Focus |
|---|---|---|
| 1 | Mon 30 Nov – Sun 6 Dec | Category 1: knowing God · Category 2: vision, identity and purpose |
| 2 | Mon 7 – Sun 13 Dec | Faith, salvation, grace · Leadership and structure |
| 3 | Mon 14 – Sun 20 Dec | Holy Spirit and character · Programmes and presence |
| 4 | Mon 21 – Sun 27 Dec | Spiritual maturity · Operations and future growth |
| **Wrap-up** | **Mon 28 – Wed 30 Dec** (short final week) | Looking back and looking ahead · Wrap-up and launch |

- The wrap-up is the **final** week. Nothing repeats or loops after it.
- Reminders stop after the end date, and the dashboard says the journey is complete.
- Meetings that would fall after the end date are hidden. In the wrap-up week, Fri–Sun meetings fall after Wed 30 Dec, so there are none unless the admin adds a Mon–Wed meeting.
- Admin can change the dates under **Program dates & reminder times**.
  - The start date always moves to the Monday of its week.
  - The end date stays as entered, so the last week can be short.
  - Saving moves every member to the new start date.
- `npm run db:sync-plan` makes the activities match the PDFs (`lib/plan-content.ts`), adds the final wrap-up meeting and sets the dates. It renames tasks in place and never deletes anything people have answered.

### Member pages

| Page | What it shows |
|---|---|
| **Check-in** (`/check-in`, after login) | One question at a time for what is still open: mandatory daily habits and today's Category 1 activity, a group session only on its meeting day, and Category 2 checkpoints during their week. **Done** (saved, with an optional "tell us about it" note — which verse, which song) or **Later** (not saved, asked again next login). There is no "No / Not yet" for today. One-off: Monday 30 Nov 2026 activities are asked as "Had you completed this?" **Yes / No** (until 6 Dec), because the start was delayed by the weather. **Skip** goes straight to the dashboard. |
| **Today** (`/dashboard`) | Today's activities with a single **Done** button; once done, a small box to tell us about it (saved to the database). Anything not done disappears when the day ends (Category 2 checkpoints at the end of the week). Old "Not yet" answers are ignored, so those activities came back. |
| **Plan** (`/dashboard/plan`) | Both categories, every week, every activity from the PDFs, each marked **Done / Not done / Partly / Open / Upcoming**, plus the weekly focus and end-of-week expectations. |
| **Journey** (`/dashboard/journey`) | Progress so far: whole-journey %, % of what has been due so far, per category and per week. |
| **Meetings** (`/dashboard/meetings`) | This week's meetings and what will be discussed. |

**How progress is counted:** each activity is 0% until marked Done, then 100%. Daily habits count once per day. Weekly activities and group sessions count once per week. Overall = done ÷ all activities in the journey.

### Admin pages (admin only, separate "Admin" menu)

| Page | What it does |
|---|---|
| **Settings** (`/admin`) | Programme dates, reminder times, meetings (each one *Every week* or *one week only*). |
| **Activities** (`/admin/activities`) | Every Category 1 and 2 activity grouped by week, how many answers each has, plus **Add task**. |
| **Members** (`/admin/members`) | Everyone using the system with their overall %, done and not-done counts and last answer. Open a member to see every activity done and not done, week by week. |

The activities come from the PDFs via `lib/plan-content.ts`. After editing that file, run `npm run db:sync-plan`. It updates titles in place and keeps everyone's answers.

## Reminders (email via Resend)

Members never get one email per task. At each reminder time they get **one combined email** listing everything still due. If nothing is pending, no email is sent.

### Default schedule

| Reminder | Default times | What the email contains |
|---|---|---|
| **Category 1 · daily habits** | 06:00, 12:00, 18:00, 00:00 | Today's mandatory daily habits + today's weekly activity that are **not yet marked done** |
| **Category 2 · weekly checkpoints** | 08:00, 12:00, 18:00 | This week's Category 2 checkpoints **not yet done** this week |
| **Meetings this week** | 18:00, every day | All of this week's meeting times and what they will discuss (the week's theme + checkpoints) |

When reminders share a time, they go out as **one** email. With the defaults, 12:00 and 18:00 each send a single email covering both tracks, plus the meetings at 18:00.

### Weekly meetings (Category 2)

Default: **3 meetings per week**:

| Day | Time |
|---|---|
| Friday | 21:00 – 21:30 |
| Saturday | 21:00 – 21:30 |
| Sunday | 21:00 – 21:30 |

Each week's meetings discuss that week's Category 2 theme:

| Week | Theme |
|---|---|
| 1 | Vision, identity and purpose |
| 2 | Leadership and structure |
| 3 | Programmes and presence |
| 4 | Operations and future growth |
| Wrap-up | Wrap-up and launch (Mon 28 – Wed 30 Dec) |

Admin can add, edit (title, day, start/end) or delete meetings, or switch one off, under **Weekly meetings**.

## Changing settings (admin)

At `/admin`:

1. **Program dates & reminder times**
   - Start date and end date.
   - Category 1 times, e.g. `06:00, 12:00, 18:00, 00:00`.
   - Category 2 times, e.g. `08:00, 12:00, 18:00`.
   - Daily meeting reminder time, e.g. `18:00`.

   Use 24-hour `HH:MM`, separated by commas.
2. **Weekly meetings**: edit each row and click **Save**, or use **Add meeting**.
3. **Tasks**: add or delete track tasks (week, day, time).

## How sending works (technical)

The emails are sent by the app itself, from `GET /api/cron/reminders`, via Resend. Something only has to **open that URL every minute**. Each time, the app checks whether a reminder time is due and, if so, sends the emails.

**Who opens it: Supabase pg_cron** (free, on time to the minute). This is set up once after the site is live:

1. In Vercel, set the `CRON_SECRET` env var (any long random string) and redeploy.
2. Open `supabase/cron-reminders.sql` and put your live site URL and the same `CRON_SECRET` into step 2.
3. Paste the whole file into **Supabase → SQL Editor** and run it.
4. Check it is working with the queries at the bottom of that file. In `net._http_response`, status `200` means OK and `401` means a wrong secret.

Details:

- A time fires any time within **15 minutes** after it, so a late or missed run still sends it.
- Each member gets each time at most once per day. Before sending, the run records ("claims") the time in the `digest_logs` table, so overlapping runs can never double-send. A failed send removes that record so the next run retries.
- Settings live in `reminder_settings` (one row, id `default`). Meetings live in `meetings`. If they are missing, the app creates the defaults on first use.
- Emails send only when `RESEND_API_KEY` (and ideally `RESEND_FROM_EMAIL`) are set.
- `vercel.json` has **no** crons. Vercel Hobby rejects jobs that run more than once per day, so reminders **and** keepalive both run from Supabase (`supabase/cron-reminders.sql`).

## Emails the app sends

1. The reminder emails above.
2. **Password reset** emails (`/forgot-password`).

Login and signup never send email. New accounts are confirmed immediately.
