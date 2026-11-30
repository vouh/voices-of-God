import { Resend } from "resend";

const apiKey = process.env.RESEND_API_KEY;
export const resend = apiKey ? new Resend(apiKey) : null;

export function getFromAddress() {
  return process.env.RESEND_FROM_EMAIL ?? "Voices of God <onboarding@resend.dev>";
}

export async function sendReminderEmail(opts: {
  to: string;
  username: string;
  taskTitle: string;
  taskDescription?: string | null;
  whenLabel: string;
  offsetMinutes: number;
}) {
  if (!resend) return { ok: false as const, error: "Resend not configured" };

  const urgency =
    opts.offsetMinutes === 0
      ? "It's time"
      : `In ${opts.offsetMinutes} minutes`;

  const subject = `${urgency}: ${opts.taskTitle}`;
  const html = `
<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#f7f1e8;font-family:Georgia,serif;color:#1a2332;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f7f1e8;padding:32px 16px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e8dcc8;">
        <tr><td style="background:#3d5a45;padding:24px 28px;">
          <p style="margin:0;color:#d4bc7a;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;">Voices of God</p>
          <h1 style="margin:8px 0 0;color:#fff;font-size:22px;font-weight:normal;">${urgency}</h1>
        </td></tr>
        <tr><td style="padding:28px;">
          <p style="margin:0 0 12px;font-size:16px;">Hello ${escapeHtml(opts.username)},</p>
          <p style="margin:0 0 16px;font-size:16px;line-height:1.5;">
            You have <strong>${escapeHtml(opts.taskTitle)}</strong> ${escapeHtml(opts.whenLabel)}.
          </p>
          ${
            opts.taskDescription
              ? `<p style="margin:0 0 16px;font-size:15px;line-height:1.5;color:#3d5a45;">${escapeHtml(opts.taskDescription)}</p>`
              : ""
          }
          <p style="margin:24px 0 0;">
            <a href="${process.env.NEXT_PUBLIC_SITE_URL}/dashboard"
               style="display:inline-block;background:#3d5a45;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-size:14px;">
              Open your dashboard
            </a>
          </p>
        </td></tr>
        <tr><td style="padding:16px 28px;background:#f7f1e8;font-size:12px;color:#8a9a8e;">
          A gentle reminder from your Voices of God journey.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const { error } = await resend.emails.send({
    from: getFromAddress(),
    to: opts.to,
    subject,
    html,
  });

  if (error) return { ok: false as const, error: error.message };
  return { ok: true as const };
}

export async function sendPasswordResetEmail(opts: {
  to: string;
  resetUrl: string;
}) {
  if (!resend) return { ok: false as const, error: "Resend not configured" };

  const subject = "Reset your Voices of God password";
  const html = `
<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#f7f1e8;font-family:Georgia,serif;color:#1a2332;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f7f1e8;padding:32px 16px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e8dcc8;">
        <tr><td style="background:#3d5a45;padding:24px 28px;">
          <p style="margin:0;color:#d4bc7a;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;">Voices of God</p>
          <h1 style="margin:8px 0 0;color:#fff;font-size:22px;font-weight:normal;">Password reset</h1>
        </td></tr>
        <tr><td style="padding:28px;">
          <p style="margin:0 0 12px;font-size:16px;">Hello,</p>
          <p style="margin:0 0 16px;font-size:16px;line-height:1.5;">
            We received a request to reset your password. Click the button below to choose a new one.
            This link expires in about an hour.
          </p>
          <p style="margin:24px 0 0;">
            <a href="${escapeHtml(opts.resetUrl)}"
               style="display:inline-block;background:#3d5a45;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-size:14px;">
              Reset password
            </a>
          </p>
          <p style="margin:20px 0 0;font-size:13px;line-height:1.5;color:#8a9a8e;">
            If you did not ask for this, you can ignore this email.
          </p>
        </td></tr>
        <tr><td style="padding:16px 28px;background:#f7f1e8;font-size:12px;color:#8a9a8e;">
          Voices of God · keep growing.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const { error } = await resend.emails.send({
    from: getFromAddress(),
    to: opts.to,
    subject,
    html,
  });

  if (error) return { ok: false as const, error: error.message };
  return { ok: true as const };
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
