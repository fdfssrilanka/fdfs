"use client";

import Link from "next/link";
import { useActionState } from "react";
import { forgotPassword, resetPassword } from "./password-actions";

const field = "mt-1 block min-h-11 w-full border border-line bg-surface-2 px-3 text-base text-ink outline-none focus:border-accent";
const button = "min-h-11 w-full bg-accent px-4 text-sm font-extrabold text-accent-ink disabled:opacity-60";

export function OwnerForgotForm() {
  const [state, action, pending] = useActionState(forgotPassword, undefined);
  if (state?.sent) return <p role="status" className="mt-6 border border-green px-4 py-3 text-sm font-semibold text-green">{state.sent}</p>;
  return (
    <form action={action} className="mt-6 space-y-4">
      <label className="block text-sm font-semibold">Email
        <input name="email" type="email" required autoComplete="username" className={field} />
      </label>
      {state?.error && <p role="alert" className="text-sm font-semibold text-accent">{state.error}</p>}
      <button disabled={pending} className={button}>{pending ? "Sending…" : "Email me a link"}</button>
      <p className="text-center text-sm text-muted">
        <Link href="/login" className="font-semibold text-ink underline hover:text-accent">Back to sign in</Link>
      </p>
    </form>
  );
}

export function OwnerResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPassword.bind(null, token), undefined);
  return (
    <form action={action} className="mt-6 space-y-4">
      <label className="block text-sm font-semibold">New password
        <input name="password" type="password" required minLength={10} maxLength={200} autoComplete="new-password" className={field} />
        <span className="mt-1 block text-xs font-normal text-muted">At least 10 characters.</span>
      </label>
      <label className="block text-sm font-semibold">Type it again
        <input name="again" type="password" required minLength={10} maxLength={200} autoComplete="new-password" className={field} />
      </label>
      {state?.error && <p role="alert" className="text-sm font-semibold text-accent">{state.error}</p>}
      <button disabled={pending} className={button}>{pending ? "Saving…" : "Save my new password"}</button>
    </form>
  );
}
