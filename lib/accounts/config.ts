/**
 * Visitor accounts (sign up to keep saved movies and theatres on every device).
 *
 * They need a Postgres database (DATABASE_URL) and a signing secret (AUTH_SECRET, 32+ characters).
 * Until both are set the whole feature stays hidden and saved items stay in the browser, exactly as before.
 * This is separate from the owner/admin backend in lib/backend, which runs on Cloudflare D1.
 */
export const accountsEnabled = () => !!process.env.DATABASE_URL && (process.env.AUTH_SECRET?.length ?? 0) >= 32;

/** Signed, httpOnly session cookie. */
export const SESSION_COOKIE = "fdfs_member";
/** Readable "a session probably exists" marker, so signed-out visitors never trigger a request to the server. */
export const HINT_COOKIE = "fdfs_m";
export const SESSION_DAYS = 30;

export const MAX_SAVED_PER_KIND = 300;
