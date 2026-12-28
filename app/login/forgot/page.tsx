import type { Metadata } from "next";
import { OwnerForgotForm } from "../PasswordForms";

export const metadata: Metadata = { title: "Forgot password | fdfs.lk", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function OwnerForgotPage() {
  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="font-display text-4xl uppercase leading-none">Forgot your password?</h1>
      <p className="mt-2 text-sm text-muted">For theatre owners and fdfs.lk admins. We will email you a link to choose a new password.</p>
      <OwnerForgotForm />
    </div>
  );
}
