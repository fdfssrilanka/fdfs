import { endSession, fakeVerify, getMember, hashPassword, startSession, verifyPassword } from "./auth";
import { accountsEnabled } from "./config";
import { query } from "./db";

/** What the forms get back. On success the page does a full navigation to `next`, so the whole site picks up the new session. */
export interface FormState {
  error?: string;
  ok?: boolean;
  next?: string;
}

const MAX_SIGNUPS_PER_HOUR = 200;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type Input = Record<string, unknown>;
const field = (b: Input, key: string, max: number) => (typeof b[key] === "string" ? (b[key] as string).trim().slice(0, max) : "");

/** Only ever go back to a page on this site. */
const safeNext = (v: unknown) => (typeof v === "string" && /^\/(?![/\\])[^\s]*$/.test(v) && !v.startsWith("/account/sign") ? v : "/saved");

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
    await startSession(rows[0].id);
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

    const m = (await query<{ id: number; password_hash: string }>("SELECT id, password_hash FROM members WHERE email = $1", [email]))[0];
    const ok = m ? await verifyPassword(password, m.password_hash) : (await fakeVerify(password), false);
    await query("INSERT INTO member_login_attempts (email, ok) VALUES ($1, $2)", [email, ok]);
    await query("DELETE FROM member_login_attempts WHERE ts < now() - interval '1 day'");
    if (!ok || !m) return { error: "Wrong email or password." };

    await query("UPDATE members SET last_login_at = now() WHERE id = $1", [m.id]);
    await startSession(m.id);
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
