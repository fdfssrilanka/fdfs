import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getMember } from "@/lib/accounts/auth";
import { accountsEnabled } from "@/lib/accounts/config";
import { safeNext } from "@/lib/accounts/next";
import AuthForm from "../AuthForm";

export const metadata: Metadata = { title: "Create an account | fdfs.lk", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ next?: string; why?: string }> }) {
  if (!accountsEnabled()) notFound();
  const { next = "/saved", why } = await searchParams;
  if (await getMember().catch(() => null)) {
    const back = safeNext(next);
    redirect(back.startsWith("/") ? "/account" : back);
  }
  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="font-display text-4xl uppercase leading-none">Create an account</h1>
      {why === "save" && <p className="mt-3 border-l-4 border-accent bg-surface-2 px-3 py-2 text-sm font-semibold">To save a movie, register with your email address. It takes a few seconds, and the movie is saved as soon as you are in.</p>}
      <p className="mt-2 text-sm text-muted">Free. One login for the movies and theatres you save and the tickets you book, on your phone and your computer. Anything you already saved in this browser is added to your account.</p>
      <AuthForm mode="sign-up" next={next} />
    </div>
  );
}
