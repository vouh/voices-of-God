import { Resend } from "resend";
import { getPublicSiteUrlSync } from "@/lib/site-url";

const apiKey = process.env.RESEND_API_KEY;
export const resend = apiKey ? new Resend(apiKey) : null;

export function getFromAddress() {
  return process.env.RESEND_FROM_EMAIL ?? "Voices of God <onboarding@resend.dev>";
}

export type DigestSection = {
  heading: string;
  intro?: string;
  items: string[];
};

/** One combined reminder email covering everything due at a time slot. */
export async function sendDigestEmail(opts: {
  to: string;
  username: string;
  subject: string;
  sections: DigestSection[];
}) {
  if (!resend) return { ok: false as const, error: "Resend not configured" };

  const sectionsHtml = opts.sections
    .map(
      (s) => `
          <h2 style="margin:24px 0 8px;font-size:17px;font-weight:normal;color:#3c5d6c;">${escapeHtml(s.heading)}</h2>
          ${s.intro ? `<p style="margin:0 0 8px;font-size:15px;line-height:1.5;">${escapeHtml(s.intro)}</p>` : ""}
          <ul style="margin:0;padding-left:20px;font-size:15px;line-height:1.7;">
            ${s.items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}
          </ul>`
    )
    .join("");

  const html = `
<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#eef2f3;font-family:Georgia,serif;color:#3c5d6c;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f3;padding:32px 16px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden;border:1px solid #d7e0e4;">
        <tr><td style="background:#3c5d6c;padding:24px 28px;">
          <p style="margin:0;color:#f9c87c;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;">Voices of God</p>
          <h1 style="margin:8px 0 0;color:#fff;font-size:22px;font-weight:normal;">${escapeHtml(opts.subject)}</h1>
        </td></tr>
        <tr><td style="padding:28px;">
          <p style="margin:0;font-size:16px;">Hello ${escapeHtml(opts.username)},</p>
          ${sectionsHtml}
          <p style="margin:28px 0 0;">
            <a href="${getPublicSiteUrlSync()}/dashboard"
               style="display:inline-block;background:#26c2a3;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-size:14px;">
              Open your dashboard
            </a>
          </p>
        </td></tr>
        <tr><td style="padding:16px 28px;background:#eef2f3;font-size:12px;color:#7a93a0;">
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
    subject: opts.subject,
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
<body style="margin:0;padding:0;background:#eef2f3;font-family:Georgia,serif;color:#3c5d6c;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f3;padding:32px 16px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden;border:1px solid #d7e0e4;">
        <tr><td style="background:#3c5d6c;padding:24px 28px;">
          <p style="margin:0;color:#f9c87c;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;">Voices of God</p>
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
               style="display:inline-block;background:#26c2a3;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-size:14px;">
              Reset password
            </a>
          </p>
          <p style="margin:20px 0 0;font-size:13px;line-height:1.5;color:#7a93a0;">
            If you did not ask for this, you can ignore this email.
          </p>
        </td></tr>
        <tr><td style="padding:16px 28px;background:#eef2f3;font-size:12px;color:#7a93a0;">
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
