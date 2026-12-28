import { createHash, randomBytes } from "node:crypto";
import { SITE_URL } from "@/lib/site";
import { endSession, fakeVerify, getMember, hashPassword, startSession, verifyPassword } from "./auth";
import { emailEnabled, resetEmail, sendEmail } from "./email";
import { accountsEnabled } from "./config";
import { query } from "./db";
import { safeNext } from "./next";

/** What the forms get back. On success the page does a full navigation to `next`, so the whole site picks up the new session. */
export interface FormState {
  error?: string;
  /** A note to show instead of navigating (the "check your email" answer). */
  message?: string;
  ok?: boolean;
  next?: string;
}

const MAX_SIGNUPS_PER_HOUR = 200;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type Input = Record<string, unknown>;
const field = (b: Input, key: string, max: number) => (typeof b[key] === "string" ? (b[key] as string).trim().slice(0, max) : "");

const unavailable: FormState = { error: "Accounts are unavailable right now. Please try again in a few minutes." };

export async function signUp(b: Input): Promise<FormState> {
  if (!accountsEnabled()) return unavailable;
  if (b.website) return { ok: true, next: "/" }; // hidden field only bots fill in
  const name = field(b, "name", 60);
  const email = field(b, "email", 254).toLowerCase();
  const password = typeof b.password === "string" ? b.password : "";
  if (!EMAIL.test(email)) return { error: "Enter a valid email address." };
  if (password.length < 8) return { error: "Use a password of at least 8 characters." };
  if (password.length > 128) return { error: "That password is too long (128 characters at most)." };

  try {
    const [{ n }] = await query<{ n: number }>("SELECT count(*)::int AS n FROM members WHERE created_at > now() - interval '1 hour'");
    if (n >= MAX_SIGNUPS_PER_HOUR) return { error: "A lot of people are signing up right now. Please try again in a little while." };
    const rows = await query<{ id: number }>(
      "INSERT INTO members (email, name, password_hash, last_login_at) VALUES ($1, $2, $3, now()) ON CONFLICT (email) DO NOTHING RETURNING id",
      [email, name, await hashPassword(password)],
    );
    if (!rows[0]) return { error: "There is already an account with that email. Sign in instead." };
    await startSession({ id: rows[0].id, email, name });
  } catch {
    return unavailable;
  }
  return { ok: true, next: safeNext(b.next) };
}

export async function signIn(b: Input): Promise<FormState> {
  if (!accountsEnabled()) return unavailable;
  const email = field(b, "email", 254).toLowerCase();
  const password = typeof b.password === "string" ? b.password : "";
  if (!email || !password) return { error: "Enter your email and password." };
  if (password.length > 128) return { error: "Wrong email or password." };

  try {
    const [{ n }] = await query<{ n: number }>("SELECT count(*)::int AS n FROM member_login_attempts WHERE email = $1 AND NOT ok AND ts > now() - interval '15 minutes'", [email]);
    if (n >= 5) return { error: "Too many failed attempts. Try again in 15 minutes." };

    const m = (await query<{ id: number; name: string; password_hash: string }>("SELECT id, name, password_hash FROM members WHERE email = $1", [email]))[0];
    const ok = m ? await verifyPassword(password, m.password_hash) : (await fakeVerify(password), false);
    await query("INSERT INTO member_login_attempts (email, ok) VALUES ($1, $2)", [email, ok]);
    await query("DELETE FROM member_login_attempts WHERE ts < now() - interval '1 day'");
    if (!ok || !m) return { error: "Wrong email or password." };

    await query("UPDATE members SET last_login_at = now() WHERE id = $1", [m.id]);
    await startSession({ id: m.id, email, name: m.name });
  } catch {
    return unavailable;
  }
  return { ok: true, next: safeNext(b.next) };
}

export async function signOut(): Promise<FormState> {
  await endSession();
  return { ok: true, next: "/" };
}

/** Deletes the account and everything saved to it. Asks for the password so a borrowed, signed-in phone can't do it. */
export async function deleteAccount(b: Input): Promise<FormState> {
  if (!accountsEnabled()) return unavailable;
  const password = typeof b.password === "string" ? b.password : "";
  try {
    const m = await getMember();
    if (!m) return { error: "You are signed out. Sign in again first." };
    const row = (await query<{ password_hash: string }>("SELECT password_hash FROM members WHERE id = $1", [m.id]))[0];
    if (!row || password.length > 128 || !(await verifyPassword(password, row.password_hash))) return { error: "That password is not right." };
    await query("DELETE FROM members WHERE id = $1", [m.id]);
    await endSession();
  } catch {
    return unavailable;
  }
  return { ok: true, next: "/" };
}

/* ---- Forgot password ---------------------------------------------------------------------------------------------------- */

export const RESET_MINUTES = 60;
const MAX_RESETS_PER_MEMBER_HOUR = 3;
const MAX_RESETS_PER_HOUR = 200;
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
const tokenOf = (b: Input) => (typeof b.token === "string" && /^[A-Za-z0-9_-]{20,100}$/.test(b.token) ? b.token : "");

/** The same answer whether or not the address has an account, so the form cannot be used to find out who has one. */
const SENT = "If that address has an fdfs.lk account, we have emailed it a link to choose a new password. It works for one hour. Check your spam folder too.";

export async function forgotPassword(b: Input): Promise<FormState> {
  if (!accountsEnabled()) return unavailable;
  if (!emailEnabled()) return { error: "Password reset by email is not switched on yet. Email fdfssrilanka@gmail.com and we will help." };
  const email = field(b, "email", 254).toLowerCase();
  if (!EMAIL.test(email)) return { error: "Enter a valid email address." };
  try {
    const [{ n }] = await query<{ n: number }>("SELECT count(*)::int AS n FROM member_password_resets WHERE created_at > now() - interval '1 hour'");
    if (n >= MAX_RESETS_PER_HOUR) return { error: "A lot of people are asking for links right now. Please try again in a little while." };
    const m = (await query<{ id: number; name: string }>("SELECT id, name FROM members WHERE email = $1", [email]))[0];
    if (!m) return { ok: true, message: SENT };
    const [{ recent }] = await query<{ recent: number }>("SELECT count(*)::int AS recent FROM member_password_resets WHERE member_id = $1 AND created_at > now() - interval '1 hour'", [m.id]);
    if (recent >= MAX_RESETS_PER_MEMBER_HOUR) return { ok: true, message: SENT };
    // The link always points at fdfs.lk itself, never at the Host the request came in on, so a forged Host cannot steal it.
    const token = randomBytes(32).toString("base64url");
    const [row] = await query<{ id: string }>(
      `INSERT INTO member_password_resets (member_id, token_hash, expires_at) VALUES ($1, $2, now() + interval '${RESET_MINUTES} minutes') RETURNING id::text`,
      [m.id, hashToken(token)],
    );
    const mail = resetEmail({ what: "fdfs.lk account", name: m.name, link: `${SITE_URL}/account/reset/${token}`, minutes: RESET_MINUTES });
    await sendEmail({ to: email, ...mail, idempotencyKey: `member-reset-${row?.id}` });
  } catch {
    return unavailable;
  }
  return { ok: true, message: SENT };
}

/** Whether a reset link still works (for the page, before the form is shown). */
export async function resetLinkWorks(token: string): Promise<boolean> {
  if (!accountsEnabled() || !/^[A-Za-z0-9_-]{20,100}$/.test(token)) return false;
  const rows = await query("SELECT 1 FROM member_password_resets WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()", [hashToken(token)]);
  return rows.length > 0;
}

/** Set the new password through a link. Every sign-in made before it stops working, then the member is signed in here. */
export async function resetPassword(b: Input): Promise<FormState> {
  if (!accountsEnabled()) return unavailable;
  const token = tokenOf(b);
  const password = typeof b.password === "string" ? b.password : "";
  if (password.length < 8) return { error: "Use a password of at least 8 characters." };
  if (password.length > 128) return { error: "That password is too long (128 characters at most)." };
  const gone: FormState = { error: "This link has been used or has expired. Ask for a new one." };
  if (!token) return gone;
  try {
    const hash = await hashPassword(password);
    // Marking the link used and changing the password in one statement means two tabs cannot both use it.
    const [m] = await query<{ id: number; email: string; name: string }>(
      `WITH used AS (
         UPDATE member_password_resets SET used_at = now() WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now() RETURNING member_id
       ), changed AS (
         UPDATE members SET password_hash = $2, password_changed_at = now() WHERE id = (SELECT member_id FROM used) RETURNING id, email, name
       ), others AS (
         UPDATE member_password_resets SET used_at = now() WHERE member_id = (SELECT member_id FROM used) AND used_at IS NULL AND token_hash <> $1
       )
       SELECT id, email, name FROM changed`,
      [hashToken(token), hash],
    );
    if (!m) return gone;
    await startSession(m);
  } catch {
    return unavailable;
  }
  return { ok: true, next: "/account" };
}