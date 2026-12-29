import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";

/**
 * Creates (or resets the password of) an admin account for the owner area.
 *   npm run db:seed-admin -- you@example.com [--remote]
 * The password is asked for, hidden, so it never lands in the Terminal history.
 * Same PBKDF2 format as lib/backend/auth.ts.
 */
const args = process.argv.slice(2);
const remote = args.includes("--remote");
const email = (args.find((a) => !a.startsWith("--")) ?? "").trim().toLowerCase();
const MIN = 10;

// One reader for the whole run. While `muted`, typing is not echoed.
const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: !!process.stdin.isTTY });
let muted = false;
const out = rl as unknown as { _writeToOutput: (s: string) => void; output: NodeJS.WriteStream };
out._writeToOutput = (s: string) => {
  if (!muted) out.output.write(s);
};
const lines = rl[Symbol.asyncIterator]();

async function ask(question: string): Promise<string> {
  out.output.write(question);
  muted = true;
  const next = await lines.next();
  muted = false;
  if (process.stdin.isTTY) out.output.write("\n");
  if (next.done) throw new Error("No answer given. Nothing was changed.");
  return next.value;
}

async function main() {
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    throw new Error("usage: npm run db:seed-admin -- you@example.com [--remote]");
  }
  const password = await ask(`Password (at least ${MIN} characters, hidden): `);
  if (password.length < MIN) throw new Error(`Choose a password of at least ${MIN} characters. Nothing was changed.`);
  if ((await ask("Type it again: ")) !== password) throw new Error("The two passwords do not match. Nothing was changed.");
  rl.close();

  const b64 = (b: ArrayBuffer | Uint8Array) => Buffer.from(b instanceof Uint8Array ? b : new Uint8Array(b)).toString("base64url");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 100_000 }, key, 256);
  const hash = `pbkdf2$100000$${b64(salt)}$${b64(bits)}`;

  const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
  const sql = `INSERT INTO users (email, name, role, password_hash) VALUES (${q(email)}, 'Admin', 'admin', ${q(hash)})
  ON CONFLICT(email) DO UPDATE SET password_hash = excluded.password_hash, role = 'admin', disabled = 0;`;
  const dir = mkdtempSync(join(tmpdir(), "fdfs-seed-"));
  const file = join(dir, "seed.sql");
  writeFileSync(file, sql);
  try {
    execFileSync("npx", ["wrangler", "d1", "execute", "fdfs-db", remote ? "--remote" : "--local", "--file", file], { stdio: "inherit" });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  console.log(`admin ${email} ready (${remote ? "live" : "local"} database). Sign in at /login.`);
}

main().catch((err) => {
  rl.close();
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
