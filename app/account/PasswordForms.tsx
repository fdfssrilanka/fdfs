"use client";

import Link from "next/link";
import { useState } from "react";
import { post } from "./post";

const field = "mt-1 block min-h-11 w-full border border-line bg-surface-2 px-3 text-base text-ink outline-none focus:border-accent";
const button = "min-h-11 w-full bg-accent px-4 text-sm font-extrabold text-accent-ink disabled:opacity-60";

/** Ask for a link. The answer is the same whether or not the address has an account. */
export function ForgotForm() {
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await post("forgot", { email: new FormData(e.currentTarget).get("email") });
    setBusy(false);
    if (res.ok) setSent(res.message ?? "Check your email.");
    else setError(res.error ?? "Something went wrong. Please try again.");
  }

  if (sent) return <p role="status" className="mt-6 border border-green px-4 py-3 text-sm font-semibold text-green">{sent}</p>;
  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <label className="block text-sm font-semibold">Email
        <input name="email" type="email" required maxLength={254} autoComplete="email" className={field} />
      </label>
      {error && <p role="alert" className="text-sm font-semibold text-accent">{error}</p>}
      <button disabled={busy} className={button}>{busy ? "Sending…" : "Email me a link"}</button>
      <p className="text-center text-sm text-muted">
        <Link href="/account/sign-in" className="font-semibold text-ink underline hover:text-accent">Back to sign in</Link>
      </p>
    </form>
  );
}

/** Choose the new password. On success the member is signed in and goes to their account. */
export function ResetForm({ token }: { token: string }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("password") !== f.get("again")) {
      setError("The two passwords are not the same.");
      return;
    }
    setBusy(true);
    setError("");
    const res = await post("reset", { token, password: f.get("password") });
    if (!res.ok) {
      setError(res.error ?? "Something went wrong. Please try again.");
      setBusy(false);
      return;
    }
    window.location.assign(res.next ?? "/account");
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <label className="block text-sm font-semibold">New password
        <input name="password" type="password" required minLength={8} maxLength={128} autoComplete="new-password" className={field} />
        <span className="mt-1 block text-xs font-normal text-muted">At least 8 characters.</span>
      </label>
      <label className="block text-sm font-semibold">Type it again
        <input name="again" type="password" required minLength={8} maxLength={128} autoComplete="new-password" className={field} />
      </label>
      {error && <p role="alert" className="text-sm font-semibold text-accent">{error}</p>}
      <button disabled={busy} className={button}>{busy ? "Saving…" : "Save my new password"}</button>
    </form>
  );
}
