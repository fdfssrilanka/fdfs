"use client";
import Link from "next/link";
import { useFavorites } from "./FavoritesProvider";

/** The sentence on /saved about where saved items live, which depends on whether accounts exist and who is signed in. */
export default function SavedNote() {
  const { accounts, member } = useFavorites();
  if (member) return <>They are kept in your account{member.name ? `, ${member.name}` : ""}, so you will see them on every device you sign in on.</>;
  if (accounts) {
    return (
      <>
        Right now they stay in this browser only.{" "}
        <Link href="/account/sign-up?next=/saved" className="font-semibold text-ink underline hover:text-accent">Create a free account</Link> to keep them on every device, or{" "}
        <Link href="/account/sign-in?next=/saved" className="font-semibold text-ink underline hover:text-accent">sign in</Link>.
      </>
    );
  }
  return <>Saved items stay in this browser only.</>;
}
