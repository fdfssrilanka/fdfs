import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getMember } from "@/lib/accounts/auth";
import { accountsEnabled, bookUrl } from "@/lib/accounts/config";
import { getSaved } from "@/lib/accounts/saved";
import { DeleteAccount, SignOutButton } from "./AccountActions";

export const metadata: Metadata = { title: "Your account | fdfs.lk", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  if (!accountsEnabled()) notFound();
  const m = await getMember().catch(() => null);
  if (!m) redirect("/account/sign-in?next=/account");
  const saved = await getSaved(m.id);
  return (
    <div className="mx-auto max-w-xl space-y-8 px-4 py-12">
      <div>
        <h1 className="font-display text-4xl uppercase leading-none">Your account</h1>
        <p className="mt-2 text-sm text-muted">{m.name ? `${m.name} · ` : ""}{m.email}</p>
      </div>
      <section className="border border-line p-4">
        <h2 className="text-lg font-extrabold">Saved</h2>
        <p className="mt-1 text-sm text-muted">
          {saved.movie.length} {saved.movie.length === 1 ? "movie" : "movies"} and {saved.theatre.length} {saved.theatre.length === 1 ? "theatre" : "theatres"}, kept in your account and available wherever you sign in.
        </p>
        <Link href="/saved" className="mt-3 inline-flex min-h-11 items-center bg-accent px-5 text-sm font-extrabold text-accent-ink">See what I saved</Link>
      </section>
      {bookUrl() && (
        <section className="border border-line p-4">
          <h2 className="text-lg font-extrabold">Your tickets</h2>
          <p className="mt-1 text-sm text-muted">The bookings you made while signed in, with their tickets. Same login, no need to sign in again.</p>
          <a href={`${bookUrl()}/account/tickets`} className="mt-3 inline-flex min-h-11 items-center bg-accent px-5 text-sm font-extrabold text-accent-ink">See my tickets</a>
        </section>
      )}
      <div className="flex flex-wrap gap-3">
        <SignOutButton />
      </div>
      <DeleteAccount />
    </div>
  );
}
