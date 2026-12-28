/**
 * Sending one email through Resend (https://resend.com), for "forgot password" links.
 * Needs RESEND_API_KEY (a Cloudflare secret) and a sender on a domain verified in Resend, EMAIL_FROM
 * (default "fdfs.lk <no-reply@fdfs.lk>"). Without the key, reset by email is off and the forms say so.
 */
export const emailEnabled = () => !!process.env.RESEND_API_KEY;

export async function sendEmail(mail: { to: string; subject: string; html: string; text: string; idempotencyKey: string }): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": mail.idempotencyKey.slice(0, 256) },
    body: JSON.stringify({ from: process.env.EMAIL_FROM?.trim() || "fdfs.lk <no-reply@fdfs.lk>", to: [mail.to], subject: mail.subject, html: mail.html, text: mail.text }),
  }).catch(() => null);
  return !!res?.ok;
}

const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

/** A plain, readable email with one button. Light colours on purpose: mail apps handle them best. */
export function resetEmail(input: { what: string; name: string; link: string; minutes: number }) {
  const hello = input.name ? `Hello ${input.name},` : "Hello,";
  const ask = `Someone asked to reset the password of your ${input.what}. If it was you, choose a new password with the button below. The link works once, for ${input.minutes} minutes.`;
  const ignore = "If it was not you, ignore this email: your password stays as it is.";
  const html = `<!DOCTYPE html><html lang="en"><body style="margin:0;padding:24px 12px;background:#f2f2f2;font-family:Figtree,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e1e1e;">
<div style="max-width:560px;margin:0 auto;background:#ffffff;padding:28px 24px;">
<p style="margin:0 0 20px;font-size:28px;font-weight:800;letter-spacing:0.5px;">FDFS<span style="color:#EF7622;">.LK</span></p>
<p style="margin:0 0 16px;font-size:16px;line-height:24px;">${esc(hello)}</p>
<p style="margin:0 0 16px;font-size:16px;line-height:24px;">${esc(ask)}</p>
<p style="margin:8px 0 24px;"><a href="${esc(input.link)}" style="display:inline-block;background:#E36600;color:#ffffff;padding:14px 28px;font-size:15px;font-weight:700;text-decoration:none;">Choose a new password</a></p>
<p style="margin:0 0 16px;font-size:14px;line-height:22px;color:#555555;">${esc(ignore)}</p>
</div></body></html>`;
  const text = [hello, "", ask, "", `Choose a new password: ${input.link}`, "", ignore].join("\n");
  return { subject: "Choose a new password for fdfs.lk", html, text };
}
