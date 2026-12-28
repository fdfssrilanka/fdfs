/**
 * Visitor accounts (sign up to keep saved movies and theatres on every device).
 *
 * They need a Postgres database (DATABASE_URL) and a signing secret (AUTH_SECRET, 32+ characters).
 * Until both are set the whole feature stays hidden and saved items stay in the browser, exactly as before.
 * This is separate from the owner/admin backend in lib/backend, which runs on Cloudflare D1.
 */
export const accountsEnabled = () => !!process.env.DATABASE_URL && (process.env.AUTH_SECRET?.length ?? 0) >= 32;

/**
 * Whether the pages that are built ahead of time (header, saved-film prompts, privacy and cookie text) show accounts.
 * On Cloudflare the two secrets above exist only while the site runs, not while it is built, so those pages cannot see them.
 * Set NEXT_PUBLIC_ACCOUNTS=on as a build variable (it is not a secret) to show accounts there. The sign-in pages and the
 * server calls still check accountsEnabled() themselves, so nothing works until the secrets are really set.
 */
export const accountsShown = () => accountsEnabled() || process.env.NEXT_PUBLIC_ACCOUNTS === "on";

/** Signed, httpOnly session cookie. */
export const SESSION_COOKIE = "fdfs_member";
/** Readable "a session probably exists" marker, so signed-out visitors never trigger a request to the server. */
export const HINT_COOKIE = "fdfs_m";
export const SESSION_DAYS = 30;

export const MAX_SAVED_PER_KIND = 300;

/**
 * One login for fdfs.lk and the booking platform (fdfs-book, book.fdfs.lk).
 * COOKIE_DOMAIN (".fdfs.lk" in production) makes the browser send the sign-in cookie to book.fdfs.lk too; the booking platform
 * checks the same signature with the same secret (its MEMBER_AUTH_SECRET = this AUTH_SECRET). Unset: this host only.
 * (On localhost, cookies are shared between ports anyway, so nothing is needed in development.)
 */
export const cookieDomain = () => process.env.COOKIE_DOMAIN?.trim() || undefined;
/** Where the booking platform lives, e.g. https://book.fdfs.lk. Unset: no "My tickets" link and no sign-in hand-back. */
export const bookUrl = () => (process.env.BOOK_URL ?? "").trim().replace(/\/+$/, "");
