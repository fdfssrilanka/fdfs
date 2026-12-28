import { createHmac, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";
import { cookies } from "next/headers";
import { cookieDomain, HINT_COOKIE, SESSION_COOKIE, SESSION_DAYS } from "./config";
import { query } from "./db";

export interface Member {
  id: number;
  email: string;
  name: string;
}

// scrypt (memory-hard, built into Node). N=32768 uses 32 MB and about 100 ms per check.
const N = 32768;
const R = 8;
const P = 1;

const derive = (password: string, salt: Buffer, n: number, r: number, p: number) =>
  new Promise<Buffer>((resolve, reject) => {
    const opts: ScryptOptions = { N: n, r, p, maxmem: 128 * n * r + 1024 * 1024 };
    scrypt(password.normalize("NFKC"), salt, 32, opts, (err, key) => (err ? reject(err) : resolve(key)));
  });

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64url")}$${(await derive(password, salt, N, R, P)).toString("base64url")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, n, r, p, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const want = Buffer.from(hash, "base64url");
  const got = await derive(password, Buffer.from(salt, "base64url"), Number(n), Number(r), Number(p));
  return got.length === want.length && timingSafeEqual(got, want);
}

let dummy: Promise<string> | undefined;
/** Spend the same time as a real check when the email is unknown, so response time doesn't reveal which emails have accounts. */
export async function fakeVerify(password: string) {
  dummy ??= hashPassword("not-a-real-password");
  await verifyPassword(password, await dummy);
}

function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET must be set (32+ characters).");
  return s;
}

// The "member:" prefix keeps a member token from ever being valid for anything else signed with the same secret.
const sign = (payload: string) => createHmac("sha256", secret()).update(`member:${payload}`).digest("base64url");

const cookieBase = { secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_DAYS * 86400 } as const;

/**
 * The booking platform reads this same cookie to know who is booking, without its own copy of the members table,
 * so the signed payload also carries the member's name and email (`n`, `em`). `m` and `e` are unchanged.
 */
export async function startSession(member: Member) {
  const now = Math.floor(Date.now() / 1000);
  // `i`: when it was issued, so a password change can end every sign-in made before it (see getMember).
  const payload = Buffer.from(JSON.stringify({ m: member.id, e: now + SESSION_DAYS * 86400, i: now, em: member.email, n: member.name })).toString("base64url");
  const jar = await cookies();
  const domain = cookieDomain();
  jar.set(SESSION_COOKIE, `${payload}.${sign(payload)}`, { ...cookieBase, httpOnly: true, domain });
  jar.set(HINT_COOKIE, "1", { ...cookieBase, httpOnly: false, domain });
}

/** Expires both cookies with the same Domain they were set with (a browser only removes a cookie when the attributes match). */
export async function endSession() {
  const jar = await cookies();
  const domain = cookieDomain();
  for (const name of [SESSION_COOKIE, HINT_COOKIE]) jar.set(name, "", { ...cookieBase, maxAge: 0, domain });
}

/**
 * The signed-in member, or null. The row is read on every call, so deleting an account ends its sessions at once, and so does a
 * password reset: a cookie issued before the password last changed no longer counts.
 */
export async function getMember(): Promise<Member | null> {
  const raw = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig) return null;
  const want = Buffer.from(sign(payload));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  let data: { m?: unknown; e?: unknown; i?: unknown };
  try {
    data = JSON.parse(Buffer.from(payload, "base64url").toString());
  } catch {
    return null;
  }
  if (!Number.isInteger(data.m) || typeof data.e !== "number" || data.e < Date.now() / 1000) return null;
  // A cookie from before `i` existed was issued SESSION_DAYS before it runs out.
  const issued = typeof data.i === "number" ? data.i : data.e - SESSION_DAYS * 86400;
  return (
    (
      await query<Member>(
        "SELECT id, email, name FROM members WHERE id = $1 AND (password_changed_at IS NULL OR date_trunc('second', password_changed_at) <= to_timestamp($2))",
        [data.m, issued],
      )
    )[0] ?? null
  );
}
