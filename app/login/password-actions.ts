"use server";

import { createHash, randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { emailEnabled, resetEmail, sendEmail } from "@/lib/accounts/email";
import { audit, hashPassword, startSession } from "@/lib/backend/auth";
import { exec, one } from "@/lib/backend/db";
import { SITE_URL } from "@/lib/site";

/*
 * "Forgot password" for theatre owners and fdfs.lk admins (the D1 logins behind /login).
 * The link works once, for RESET_MINUTES, and only its hash is stored. Using it signs the login out everywhere else.
 */

const RESET_MINUTES = 60;
const MIN_PASSWORD = 10;
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
const TOKEN = /^[A-Za-z0-9_-]{20,100}$/;

/** The same answer whether or not the address has a login, so the form cannot be used to find out who has one. */
const SENT = "If that address has a login, we have emailed it a link to choose a new password. It works for one hour. Check your spam folder too.";

const OFF = { error: "Password reset by email is not switched on yet. Email fdfssrilanka@gmail.com and we will help." };

export async function forgotPassword(prev: { error?: string; sent?: string } | undefined, form: FormData): Promise<{ error?: string; sent?: string }> {
  if (!emailEnabled()) return OFF;
  // Before migration 0002 is applied to the live database the table is missing: say it is not switched on rather than fail.
  return askForLink(prev, form).catch(() => OFF);
}

async function askForLink(_prev: { error?: string; sent?: string } | undefined, form: FormData): Promise<{ error?: string; sent?: string }> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
  const all = await one<{ n: number }>("SELECT COUNT(*) AS n FROM password_resets WHERE created_at > datetime('now', '-1 hour')");
  if ((all?.n ?? 0) >= 100) return { error: "Too many requests right now. Please try again in a little while." };
  const u = await one<{ id: number; name: string; disabled: number }>("SELECT id, name, disabled FROM users WHERE email = ?", email);
  if (!u || u.disabled) return { sent: SENT };
  const mine = await one<{ n: number }>("SELECT COUNT(*) AS n FROM password_resets WHERE user_id = ? AND created_at > datetime('now', '-1 hour')", u.id);
  if ((mine?.n ?? 0) >= 3) return { sent: SENT };
  const token = randomBytes(32).toString("base64url");
  const r = await exec(`INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, datetime('now', '+${RESET_MINUTES} minutes'))`, u.id, hashToken(token));
  // The link always points at fdfs.lk itself, never at the Host the request came in on.
  const mail = resetEmail({ what: "fdfs.lk owner login", name: u.name, link: `${SITE_URL}/login/reset/${token}`, minutes: RESET_MINUTES });
  await sendEmail({ to: email, ...mail, idempotencyKey: `owner-reset-${r.meta.last_row_id ?? token.slice(0, 8)}` });
  await audit(null, "password_reset.requested", `user ${u.id}`);
  return { sent: SENT };
}

/** Whether a reset link still works (for the page, before the form is shown). */
export async function resetLinkWorks(token: string): Promise<boolean> {
  if (!TOKEN.test(token)) return false;
  return !!(await one("SELECT 1 AS ok FROM password_resets WHERE token_hash = ? AND used_at IS NULL AND expires_at > datetime('now')", hashToken(token)));
}

export async function resetPassword(token: string, _prev: { error?: string } | undefined, form: FormData): Promise<{ error?: string }> {
  const password = String(form.get("password") ?? "");
  if (password !== String(form.get("again") ?? "")) return { error: "The two passwords are not the same." };
  if (password.length < MIN_PASSWORD) return { error: `Use a password of at least ${MIN_PASSWORD} characters.` };
  if (password.length > 200) return { error: "That password is too long." };
  if (!TOKEN.test(token)) return { error: "This link has been used or has expired. Ask for a new one." };
  const hash = await hashPassword(password);
  // Claim the link first: only one request can turn used_at from NULL to a time.
  const claimed = await exec("UPDATE password_resets SET used_at = datetime('now') WHERE token_hash = ? AND used_at IS NULL AND expires_at > datetime('now')", hashToken(token));
  if (!claimed.meta.changes) return { error: "This link has been used or has expired. Ask for a new one." };
  const row = await one<{ user_id: number; role: string }>("SELECT r.user_id, u.role FROM password_resets r JOIN users u ON u.id = r.user_id WHERE r.token_hash = ? AND u.disabled = 0", hashToken(token));
  if (!row) return { error: "This login is switched off. Ask fdfs.lk to switch it back on." };
  await exec("UPDATE users SET password_hash = ?, password_changed_at = datetime('now') WHERE id = ?", hash, row.user_id);
  await exec("UPDATE password_resets SET used_at = datetime('now') WHERE user_id = ? AND used_at IS NULL", row.user_id);
  await startSession(row.user_id);
  await audit({ id: row.user_id, email: "", name: "", role: row.role === "admin" ? "admin" : "owner" }, "password_reset.done");
  redirect(row.role === "admin" ? "/admin" : "/owner");
}
