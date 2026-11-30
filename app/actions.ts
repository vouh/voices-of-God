"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createClient, createServiceClient, isAdminEmail } from "@/lib/supabase/server";
import { sendPasswordResetEmail } from "@/lib/email/resend";
import { nairobiDateString } from "@/lib/dates";
import type { CompletionStatus, TaskKind } from "@prisma/client";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !user.email) throw new Error("Not signed in");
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

function isStrongPassword(password: string) {
  return (
    password.length >= 10 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
}

export async function changePassword(formData: FormData) {
  const user = await requireUser();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password !== confirm) throw new Error("Passwords do not match");
  if (!isStrongPassword(password)) {
    throw new Error(
      "Use at least 10 characters with upper, lower, number, and symbol"
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password,
    data: { must_change_password: false },
  });
  if (error) throw new Error(error.message);

  await prisma.profile.update({
    where: { id: user.id },
    data: { must_change_password: false },
  });

  const profile = await prisma.profile.findUnique({ where: { id: user.id } });
  redirect(profile?.username ? "/dashboard" : "/onboarding");
}

export async function requestPasswordReset(formData: FormData) {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  if (!email) throw new Error("Email is required");

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const admin = createServiceClient();

  const { data, error } = await admin.auth.admin.generateLink({
    type: "recovery",
    email,
    options: {
      redirectTo: `${siteUrl}/auth/callback?next=/reset-password`,
    },
  });

  // Always show success to avoid email enumeration; only send when user exists.
  if (!error && data?.properties?.action_link) {
    await sendPasswordResetEmail({
      to: email,
      resetUrl: data.properties.action_link,
    });
  }

  redirect("/forgot-password?sent=1");
}

export async function updatePasswordFromReset(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password !== confirm) throw new Error("Passwords do not match");
  if (!isStrongPassword(password)) {
    throw new Error(
      "Use at least 10 characters with upper, lower, number, and symbol"
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Reset link expired — request a new one");

  const { error } = await supabase.auth.updateUser({
    password,
    data: { must_change_password: false },
  });
  if (error) throw new Error(error.message);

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

  redirect("/dashboard");
}

export async function enrollInProgram(programId: string) {
  const user = await requireUser();
  await ensureProfile();
  const today = nairobiDateString();
  await prisma.enrollment.upsert({
    where: { user_id_program_id: { user_id: user.id, program_id: programId } },
    create: {
      user_id: user.id,
      program_id: programId,
      start_date: new Date(today),
      is_active: true,
    },
    update: { is_active: true },
  });
  revalidatePath("/dashboard");
}

export async function answerTask(taskId: string, status: CompletionStatus) {
  const user = await requireUser();
  const forDate = new Date(nairobiDateString());
  await prisma.completion.upsert({
    where: {
      user_id_task_id_for_date: {
        user_id: user.id,
        task_id: taskId,
        for_date: forDate,
      },
    },
    create: {
      user_id: user.id,
      task_id: taskId,
      for_date: forDate,
      status,
    },
    update: { status, answered_at: new Date() },
  });
  revalidatePath("/dashboard");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function adminUpsertTask(formData: FormData) {
  const user = await requireUser();
  if (!isAdminEmail(user.email)) throw new Error("Forbidden");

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
  const user = await requireUser();
  if (!isAdminEmail(user.email)) throw new Error("Forbidden");
  await prisma.task.delete({ where: { id: taskId } });
  revalidatePath("/admin");
}
