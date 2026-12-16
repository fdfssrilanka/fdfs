"use client";

import { useState } from "react";
import { forgetLocalSaved } from "@/components/FavoritesProvider";
import { post } from "./post";

const field = "mt-1 block min-h-11 w-full max-w-xs border border-line bg-surface-2 px-3 text-base text-ink outline-none focus:border-accent";

/** Forget this browser's copy of the saved lists, then reload from the top so the whole site drops the session. */
function leave() {
  forgetLocalSaved();
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full page load, so the site forgets the session everywhere
  window.location.assign("/");
}

export function SignOutButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await post("sign-out");
        leave();
      }}
      className="min-h-11 border border-line px-5 text-sm font-extrabold hover:text-accent disabled:opacity-60"
    >
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}

export function DeleteAccount() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await post("delete", { password: new FormData(e.currentTarget).get("password") });
    if (!res.ok) {
      setError(res.error ?? "Something went wrong. Please try again.");
      setBusy(false);
      return;
    }
    leave();
  }

  return (
    <details className="border border-line p-4">
      <summary className="cursor-pointer text-sm font-bold">Delete my account</summary>
      <form onSubmit={submit} className="mt-4 space-y-3">
        <p className="text-sm text-muted">This permanently deletes your account and everything saved to it. It can&apos;t be undone.</p>
        <label className="block text-sm font-semibold">Confirm with your password
          <input name="password" type="password" required maxLength={128} autoComplete="current-password" className={field} />
        </label>
        {error && <p role="alert" className="text-sm font-semibold text-accent">{error}</p>}
        <button disabled={busy} className="min-h-11 bg-accent px-5 text-sm font-extrabold text-accent-ink disabled:opacity-60">{busy ? "Deleting…" : "Delete account permanently"}</button>
      </form>
    </details>
  );
}
