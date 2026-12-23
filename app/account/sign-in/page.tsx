import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getMember } from "@/lib/accounts/auth";
import { accountsEnabled } from "@/lib/accounts/config";
import { safeNext } from "@/lib/accounts/next";
import AuthForm from "../AuthForm";

export const metadata: Metadata = { title: "Sign in | fdfs.lk", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (!accountsEnabled()) notFound();
  const { next = "/saved" } = await searchParams;
  // Already signed in (for example, sent here from the booking site): go straight back to where they came from.
  if (await getMember().catch(() => null)) {
    const back = safeNext(next);
    redirect(back.startsWith("/") ? "/account" : back);
  }
  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="font-display text-4xl uppercase leading-none">Sign in</h1>
      <p className="mt-2 text-sm text-muted">One login for fdfs.lk and booking: your saved movies and your tickets, on every device.</p>
      <AuthForm mode="sign-in" next={next} />
    </div>
  );
}
