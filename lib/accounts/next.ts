import { bookUrl } from "./config";

const FALLBACK = "/saved";

/**
 * Where to go after signing in or up. Either a page on this site, or a page on the booking platform (BOOK_URL):
 * nothing else, so a crafted link cannot send someone to another site after they sign in.
 */
export function safeNext(v: unknown): string {
  if (typeof v !== "string" || v.length > 500) return FALLBACK;
  if (/^\/(?![/\\])[^\s]*$/.test(v)) return v.startsWith("/account/sign") ? FALLBACK : v;
  const book = bookUrl();
  if (!book || !v.startsWith(`${book}/`) || /[\s\\@]/.test(v.slice(book.length))) return FALLBACK;
  try {
    return new URL(v).origin === new URL(book).origin ? v : FALLBACK;
  } catch {
    return FALLBACK;
  }
}
