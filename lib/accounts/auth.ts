import { createHmac, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";
import { cookies } from "next/headers";
import { HINT_COOKIE, SESSION_COOKIE, SESSION_DAYS } from "./config";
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

export async function startSession(memberId: number) {
  const payload = Buffer.from(JSON.stringify({ m: memberId, e: Math.floor(Date.now() / 1000) + SESSION_DAYS * 86400 })).toString("base64url");
  const jar = await cookies();
  jar.set(SESSION_COOKIE, `${payload}.${sign(payload)}`, { ...cookieBase, httpOnly: true });
  jar.set(HINT_COOKIE, "1", { ...cookieBase, httpOnly: false });
}

export async function endSession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(HINT_COOKIE);
}

/** The signed-in member, or null. The row is read on every call, so deleting an account ends its sessions at once. */
export async function getMember(): Promise<Member | null> {
  const raw = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig) return null;
  const want = Buffer.from(sign(payload));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  let data: { m?: unknown; e?: unknown };
  try {
    data = JSON.parse(Buffer.from(payload, "base64url").toString());
  } catch {
    return null;
  }
  if (!Number.isInteger(data.m) || typeof data.e !== "number" || data.e < Date.now() / 1000) return null;
  return (await query<Member>("SELECT id, email, name FROM members WHERE id = $1", [data.m]))[0] ?? null;
}
