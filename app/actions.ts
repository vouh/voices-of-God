"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createClient, createServiceClient, isAdminEmail } from "@/lib/supabase/server";
import { sendPasswordResetEmail } from "@/lib/email/resend";
import { mondayOf, nairobiDateString } from "@/lib/dates";
import { CATCH_UP_DATE, PROGRESS_RESET_AT, loadUserToday } from "@/lib/today";
import { normalizeTime, parseTimeList } from "@/lib/schedule";
import type { CompletionStatus, TaskKind } from "@prisma/client";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !user.email) throw new Error("Not signed in");
  return user;
}

async function requireAdmin() {
  const user = await requireUser();
  if (!isAdminEmail(user.email)) throw new Error("Forbidden");
  return user;
}

export async function ensureProfile() {
  const user = await requireUser();
  const existing = await prisma.profile.findUnique({ where: { id: user.id } });
  if (existing) {
    if (existing.email !== user.email) {
      return prisma.profile.update({
        where: { id: user.id },
        data: { email: user.email! },
      });
    }
    return existing;
  }
  return prisma.profile.create({
    data: { id: user.id, email: user.email! },
  });
}

const PASSWORD_RULES =
  "Use at least 8 characters, including at least 1 capital letter, at least 1 number and at least 1 special character (e.g. ! @ # ?).";

function isStrongPassword(password: string) {
  return (
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
}

/**
 * Creates an already-confirmed account so signup never sends an email.
 * Email is only used for password reset. Returns an error message instead of
 * throwing so the client sees it in production too.
 */
export async function signUpWithPassword(
  email: string,
  password: string
): Promise<{ error?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return { error: "Email is required" };
  if (!isStrongPassword(password)) return { error: PASSWORD_RULES };

  const admin = createServiceClient();
  const { data, error } = await admin.auth.admin.createUser({
    email: cleanEmail,
    password,
    email_confirm: true,
  });
  if (error) {
    return {
      error: /already|registered|exists/i.test(error.message)
        ? "An account with this email already exists — log in instead."
        : error.message,
    };
  }

  await prisma.profile.upsert({
    where: { id: data.user.id },
    create: { id: data.user.id, email: cleanEmail },
    update: {},
  });
  return {};
}

/** Turns Supabase password errors into plain messages for the form. */
function passwordErrorMessage(message: string): string {
  if (/different from the old password/i.test(message)) return "Please choose a password you haven't used before.";
  if (/session missing|not authenticated|jwt|expired/i.test(message))
    return "Your reset link has expired. Please request a new one.";
  return message;
}

export async function changePassword(formData: FormData): Promise<{ error?: string }> {
  const user = await requireUser();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password !== confirm) return { error: "Passwords do not match." };
  if (!isStrongPassword(password)) return { error: PASSWORD_RULES };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password,
    data: { must_change_password: false },
  });
  if (error) return { error: passwordErrorMessage(error.message) };

  await prisma.profile.update({
    where: { id: user.id },
    data: { must_change_password: false },
  });

  const profile = await prisma.profile.findUnique({ where: { id: user.id } });
  redirect(profile?.username ? "/check-in" : "/onboarding");
}

export async function requestPasswordReset(formData: FormData): Promise<{ error?: string }> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  if (!email) return { error: "Email is required" };

  const { getSiteUrl } = await import("@/lib/site-url");
  const siteUrl = await getSiteUrl();

  try {
    const admin = createServiceClient();
    const { data, error } = await admin.auth.admin.generateLink({
      type: "recovery",
      email,
      options: {
        redirectTo: `${siteUrl}/auth/callback?next=${encodeURIComponent("/?modal=reset")}`,
      },
    });

    // Always show success to avoid email enumeration; only send when user exists.
    if (!error && data?.properties?.hashed_token) {
      // Our own link with a server-readable one-time token (see app/auth/confirm/route.ts),
      // so the email opens the "Set a new password" modal directly.
      const resetUrl =
        `${siteUrl}/auth/confirm?token_hash=${encodeURIComponent(data.properties.hashed_token)}` +
        `&type=recovery&next=${encodeURIComponent("/?modal=reset")}`;
      const sent = await sendPasswordResetEmail({ to: email, resetUrl });
      if (!sent.ok) {
        console.error("Resend password reset failed:", sent.error);
        return { error: "Could not send the reset email. Please try again in a minute." };
      }
    }
  } catch (err) {
    console.error("requestPasswordReset", err);
    return { error: "Password reset is temporarily unavailable. Please try again shortly." };
  }

  redirect("/?modal=forgot&sent=1");
}

export async function updatePasswordFromReset(formData: FormData): Promise<{ error?: string }> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password !== confirm) return { error: "Passwords do not match." };
  if (!isStrongPassword(password)) return { error: PASSWORD_RULES };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your reset link has expired. Please request a new one." };

  const { error } = await supabase.auth.updateUser({
    password,
    data: { must_change_password: false },
  });
  if (error) return { error: passwordErrorMessage(error.message) };

  await prisma.profile.upsert({
    where: { id: user.id },
    create: {
      id: user.id,
      email: user.email ?? "",
      must_change_password: false,
    },
    update: { must_change_password: false },
  });

  redirect("/dashboard");
}

export async function saveUsername(formData: FormData) {
  const user = await requireUser();
  const username = String(formData.get("username") ?? "")
    .trim()
    .replace(/\s+/g, " ");
  if (username.length < 2) throw new Error("Choose a username of at least 2 characters");
  if (username.length > 40) throw new Error("Username is too long");

  await prisma.profile.upsert({
    where: { id: user.id },
    create: { id: user.id, email: user.email!, username },
    update: { username, email: user.email! },
  });

  redirect("/check-in");
}

const NOTE_MAX = 500;

function cleanNote(note?: string | null): string | null {
  const t = (note ?? "").trim().slice(0, NOTE_MAX);
  return t || null;
}

/**
 * Marks one of today's open activities Done (with an optional "tell us about it" note).
 * Only Done is saved for today — anything not done simply disappears when the day ends.
 * For the 30 Nov catch-up, `catchUp: "yes" | "no"` answers "Had you completed this?".
 * Upserts, so an old "Not yet" row for the same day is replaced. Returns an error message
 * instead of throwing.
 */
export async function answerTask(
  taskId: string,
  opts: { note?: string; catchUp?: "yes" | "no" } = {}
): Promise<{ error?: string }> {
  const user = await requireUser();
  const bundle = await loadUserToday(user.id);
  const item = opts.catchUp
    ? bundle.catchUp.find((i) => i.id === taskId)
    : [...bundle.cat1, ...bundle.cat2].find((i) => i.id === taskId);
  if (!item) return { error: "This activity isn't open today." };
  if (item.status) return { error: "You've already answered this one." };

  const for_date = new Date(opts.catchUp ? CATCH_UP_DATE : nairobiDateString());
  const status: CompletionStatus = opts.catchUp === "no" ? "skipped" : "done";
  const note = status === "done" ? cleanNote(opts.note) : null;
  await prisma.completion.upsert({
    where: { user_id_task_id_for_date: { user_id: user.id, task_id: taskId, for_date } },
    create: { user_id: user.id, task_id: taskId, for_date, status, note },
    update: { status, note, answered_at: new Date() },
  });
  revalidatePath("/dashboard", "layout");
  revalidatePath("/check-in");
  return {};
}

/** Saves or changes the "tell us about it" note on an activity already marked Done. */
export async function saveTaskNote(
  taskId: string,
  note: string,
  catchUp = false
): Promise<{ error?: string }> {
  const user = await requireUser();
  const bundle = await loadUserToday(user.id);
  const item = catchUp
    ? bundle.catchUp.find((i) => i.id === taskId)
    : [...bundle.cat1, ...bundle.cat2].find((i) => i.id === taskId);
  if (!item || item.status !== "done") return { error: "Mark it done first." };

  const today = new Date(nairobiDateString());
  const row = await prisma.completion.findFirst({
    where: {
      user_id: user.id,
      task_id: taskId,
      status: "done",
      answered_at: { gte: PROGRESS_RESET_AT },
      for_date: catchUp
        ? new Date(CATCH_UP_DATE)
        : item.scope === "day"
          ? today
          : { gte: new Date(today.getTime() - 6 * 86400000), lte: today },
    },
    orderBy: { for_date: "desc" },
  });
  if (!row) return { error: "Mark it done first." };
  await prisma.completion.update({ where: { id: row.id }, data: { note: cleanNote(note) } });
  revalidatePath("/dashboard", "layout");
  return {};
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function adminUpsertTask(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "") || undefined;
  const program_id = String(formData.get("program_id"));
  const title = String(formData.get("title")).trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const kind = String(formData.get("kind") || "daily") as TaskKind;
  const weekRaw = String(formData.get("week_number") ?? "");
  const dayRaw = String(formData.get("day_of_week") ?? "");
  const time = String(formData.get("scheduled_time") ?? "").trim() || null;
  const durationRaw = String(formData.get("duration_min") ?? "");
  const sort_order = Number(formData.get("sort_order") ?? 0);
  const is_active = formData.get("is_active") === "on" || formData.get("is_active") === "true";

  const data = {
    program_id,
    title,
    description,
    kind,
    week_number: weekRaw ? Number(weekRaw) : null,
    day_of_week: dayRaw ? Number(dayRaw) : null,
    scheduled_time: time,
    duration_min: durationRaw ? Number(durationRaw) : null,
    sort_order,
    is_active,
    remind_offsets: [30, 20, 5, 0],
  };

  if (id) {
    await prisma.task.update({ where: { id }, data });
  } else {
    await prisma.task.create({ data });
  }
  revalidatePath("/admin");
  revalidatePath("/dashboard");
}

export async function adminDeleteTask(taskId: string) {
  await requireAdmin();
  await prisma.task.delete({ where: { id: taskId } });
  revalidatePath("/admin");
}

export async function adminSaveReminderSettings(formData: FormData) {
  await requireAdmin();
  const cat1Raw = String(formData.get("cat1_times") ?? "").trim();
  const cat2Raw = String(formData.get("cat2_times") ?? "").trim();
  const meetingRaw = String(formData.get("meeting_reminder_time") ?? "").trim();
  const startRaw = String(formData.get("program_start") ?? "").trim();
  const endRaw = String(formData.get("program_end") ?? "").trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(startRaw) || !/^\d{4}-\d{2}-\d{2}$/.test(endRaw)) {
    throw new Error("Program dates must be YYYY-MM-DD");
  }
  if (endRaw < startRaw) throw new Error("End date must be on or after start date");

  // Weeks run Monday → Sunday, so week 1 starts on a Monday. The end date is kept
  // as entered — the final (wrap-up) week may be short.
  const program_start = mondayOf(startRaw);
  const program_end = new Date(endRaw);

  const existing = await prisma.reminderSettings.findUnique({ where: { id: "default" } });
  const cat1 = cat1Raw
    ? parseTimeList(cat1Raw)
    : existing?.cat1_times ?? ["06:00", "12:00", "18:00", "00:00"];
  const cat2 = cat2Raw
    ? parseTimeList(cat2Raw)
    : existing?.cat2_times ?? ["08:00", "12:00", "18:00"];
  const meeting = meetingRaw
    ? normalizeTime(meetingRaw)
    : existing?.meeting_reminder_time ?? "18:00";

  if (!cat1 || !cat2 || !meeting) {
    throw new Error("Times must be HH:MM in 24-hour format, e.g. 06:00, 18:00");
  }

  await prisma.reminderSettings.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      program_start,
      program_end,
      cat1_times: cat1,
      cat2_times: cat2,
      meeting_reminder_time: meeting,
    },
    update: {
      program_start,
      program_end,
      cat1_times: cat1,
      cat2_times: cat2,
      meeting_reminder_time: meeting,
    },
  });

  // Keep all active enrollments on the shared cohort start.
  await prisma.enrollment.updateMany({
    where: { is_active: true },
    data: { start_date: program_start },
  });

  revalidatePath("/admin");
  revalidatePath("/dashboard");
}

export async function adminUpsertMeeting(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "") || undefined;
  const title = String(formData.get("title") ?? "").trim() || "Weekly session";
  const day_of_week = Number(formData.get("day_of_week"));
  const start_time = normalizeTime(String(formData.get("start_time") ?? ""));
  const end_time = normalizeTime(String(formData.get("end_time") ?? ""));
  const is_active = formData.get("is_active") === "on";
  const weekRaw = String(formData.get("week_number") ?? "");
  const week_number = weekRaw ? Number(weekRaw) : null;

  if (!(day_of_week >= 1 && day_of_week <= 7)) throw new Error("Pick a day");
  if (week_number != null && !(week_number >= 1 && week_number <= 5)) throw new Error("Pick a week");
  if (!start_time || !end_time) throw new Error("Times must be HH:MM, e.g. 21:00");
  if (end_time <= start_time) throw new Error("End time must be after start time");

  const data = { title, day_of_week, week_number, start_time, end_time, is_active };
  const meeting = id
    ? await prisma.meeting.update({ where: { id }, data })
    : await prisma.meeting.create({ data });

  // Keep check-in group tasks on the same weekday as the meeting slot.
  await syncGroupTaskDaysFromMeeting(meeting.sort_order, day_of_week, week_number);

  revalidatePath("/admin");
  revalidatePath("/dashboard");
}

/** Map meeting slots → plan group tasks so admin day changes move Today check-ins. */
async function syncGroupTaskDaysFromMeeting(
  sortOrder: number,
  day_of_week: number,
  week_number: number | null
) {
  const cat1 = await prisma.program.findUnique({ where: { slug: "category-1" } });
  const cat2 = await prisma.program.findUnique({ where: { slug: "category-2" } });

  if (sortOrder === 1 && cat1) {
    await prisma.task.updateMany({
      where: {
        program_id: cat1.id,
        kind: "group",
        is_active: true,
        title: { contains: "Group session 1" },
        ...(week_number != null ? { week_number } : { week_number: { in: [1, 2, 3, 4] } }),
      },
      data: { day_of_week },
    });
  } else if (sortOrder === 2 && cat1) {
    await prisma.task.updateMany({
      where: {
        program_id: cat1.id,
        kind: "group",
        is_active: true,
        title: { contains: "Group session 2" },
        ...(week_number != null ? { week_number } : { week_number: { in: [1, 2, 3, 4] } }),
      },
      data: { day_of_week },
    });
  } else if (sortOrder === 3 && cat2) {
    await prisma.task.updateMany({
      where: {
        program_id: cat2.id,
        kind: "group",
        is_active: true,
        week_number: week_number != null ? week_number : { in: [1, 2, 3, 4] },
      },
      data: { day_of_week },
    });
  } else if (week_number === 5 || sortOrder >= 10) {
    // Wrap-up week sessions (both categories)
    await prisma.task.updateMany({
      where: { kind: "group", is_active: true, week_number: 5 },
      data: { day_of_week },
    });
  }
}

export async function adminDeleteMeeting(meetingId: string) {
  await requireAdmin();
  await prisma.meeting.delete({ where: { id: meetingId } });
  revalidatePath("/admin");
  revalidatePath("/dashboard");
}

/** Accounts an admin may not disable or delete: their own and other admins'. */
async function requireManageableMember(memberId: string) {
  const admin = await requireAdmin();
  if (memberId === admin.id) return { error: "You can't change your own account here." } as const;
  const profile = await prisma.profile.findUnique({ where: { id: memberId } });
  if (!profile) return { error: "Member not found." } as const;
  if (isAdminEmail(profile.email)) return { error: "Admin accounts can't be disabled or deleted." } as const;
  return { profile } as const;
}

/**
 * Disable (or re-enable) a member. Disabled: Supabase login is blocked (ban), any open
 * session is signed out on its next request, and no reminders are sent. Answers are kept.
 */
export async function adminSetMemberDisabled(memberId: string, disabled: boolean): Promise<{ error?: string }> {
  const check = await requireManageableMember(memberId);
  if ("error" in check) return { error: check.error };

  const { error } = await createServiceClient().auth.admin.updateUserById(memberId, {
    ban_duration: disabled ? "876000h" : "none",
  });
  if (error) return { error: error.message };

  await prisma.profile.update({
    where: { id: memberId },
    data: { is_disabled: disabled, disabled_at: disabled ? new Date() : null },
  });
  revalidatePath("/admin/members");
  revalidatePath(`/admin/members/${memberId}`);
  return {};
}

/** Permanently delete a member: their login and all of their records. Cannot be undone. */
export async function adminDeleteMember(memberId: string): Promise<{ error?: string }> {
  const check = await requireManageableMember(memberId);
  if ("error" in check) return { error: check.error };

  const { error } = await createServiceClient().auth.admin.deleteUser(memberId);
  if (error && !/not.*found/i.test(error.message)) return { error: error.message };

  // Enrollments, answers and reminder logs cascade with the profile.
  await prisma.profile.delete({ where: { id: memberId } });
  revalidatePath("/admin/members");
  redirect("/admin/members");
}
