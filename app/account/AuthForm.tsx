"use client";

import Link from "next/link";
import { useState } from "react";
import { MERGE_FLAG } from "@/components/FavoritesProvider";
import { post } from "./post";

const field = "mt-1 block min-h-11 w-full border border-line bg-surface-2 px-3 text-base text-ink outline-none focus:border-accent";

export default function AuthForm({ mode, next }: { mode: "sign-in" | "sign-up"; next: string }) {
  const up = mode === "sign-up";
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    const res = await post(mode, { name: f.get("name"), email: f.get("email"), password: f.get("password"), website: f.get("website"), next });
    if (!res.ok) {
      setError(res.error ?? "Something went wrong. Please try again.");
      setBusy(false);
      return;
    }
    // Whatever this browser had saved is added to the account on the next load. A full navigation (not a client-side one) lets the whole site pick up the new session.
    try {
      localStorage.setItem(MERGE_FLAG, "1");
    } catch {}
    window.location.assign(res.next ?? "/saved");
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      {up && (
        <label className="block text-sm font-semibold">Your name <span className="font-normal text-muted">(optional)</span>
          <input name="name" type="text" maxLength={60} autoComplete="name" className={field} />
        </label>
      )}
      <label className="block text-sm font-semibold">Email
        <input name="email" type="email" required maxLength={254} autoComplete="email" className={field} />
      </label>
      <label className="block text-sm font-semibold">Password
        <input name="password" type="password" required minLength={up ? 8 : undefined} maxLength={128} autoComplete={up ? "new-password" : "current-password"} className={field} />
        {up && <span className="mt-1 block text-xs font-normal text-muted">At least 8 characters.</span>}
      </label>
      {/* Hidden from people and screen readers; automated sign-up scripts tend to fill it in. */}
      {up && <input name="website" type="text" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />}
      {!up && (
        <p className="-mt-2 text-right text-sm">
          <Link href="/account/forgot" className="font-semibold text-ink underline hover:text-accent">Forgot your password?</Link>
        </p>
      )}
      {error && <p role="alert" className="text-sm font-semibold text-accent">{error}</p>}
      <button disabled={busy} className="min-h-11 w-full bg-accent px-4 text-sm font-extrabold text-accent-ink disabled:opacity-60">
        {busy ? (up ? "Creating your account…" : "Signing in…") : up ? "Create account" : "Sign in"}
      </button>
      <p className="text-center text-sm text-muted">
        {up ? "Already have an account? " : "New here? "}
        <Link href={`/account/${up ? "sign-in" : "sign-up"}?next=${encodeURIComponent(next)}`} className="font-semibold text-ink underline hover:text-accent">{up ? "Sign in" : "Create a free account"}</Link>
      </p>
    </form>
  );
}
