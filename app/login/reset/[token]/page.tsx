import type { Metadata } from "next";
import Link from "next/link";
import { OwnerResetForm } from "../../PasswordForms";
import { resetLinkWorks } from "../../password-actions";

// The address is the secret: kept out of search engines and never passed on as a referrer.
export const metadata: Metadata = { title: "Choose a new password | fdfs.lk", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

export default async function OwnerResetPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const works = await resetLinkWorks(token).catch(() => false);
  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="font-display text-4xl uppercase leading-none">{works ? "Choose a new password" : "This link no longer works"}</h1>
      {works ? (
        <>
          <p className="mt-2 text-sm text-muted">Anyone signed in to this login on another device will be signed out.</p>
          <OwnerResetForm token={token} />
        </>
      ) : (
        <>
          <p className="mt-2 text-sm text-muted">A password link works once, for one hour. This one has been used or has run out.</p>
          <Link href="/login/forgot" className="mt-6 inline-flex min-h-11 items-center bg-accent px-5 text-sm font-extrabold text-accent-ink">Ask for a new link</Link>
        </>
      )}
    </div>
  );
}
