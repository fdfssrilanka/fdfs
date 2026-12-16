import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getMember } from "@/lib/accounts/auth";
import { accountsEnabled } from "@/lib/accounts/config";
import AuthForm from "../AuthForm";

export const metadata: Metadata = { title: "Sign in | fdfs.lk", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (!accountsEnabled()) notFound();
  const { next = "/saved" } = await searchParams;
  if (await getMember().catch(() => null)) redirect("/account");
  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="font-display text-4xl uppercase leading-none">Sign in</h1>
      <p className="mt-2 text-sm text-muted">Get your saved movies and theatres on this device.</p>
      <AuthForm mode="sign-in" next={next} />
    </div>
  );
}
