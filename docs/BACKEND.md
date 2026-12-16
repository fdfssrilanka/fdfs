# Backend (sample)

Cloudflare D1 database, sign-in with a signed cookie, an admin area and an owner portal. Nothing here is shown on the public site.

- **Set up locally:** `npm run db:migrate`, put `AUTH_SECRET` (32+ random characters) in `.dev.vars`, then `npm run db:seed-admin -- you@example.com 'a long password'`.
- **Production:** the first deploy creates the `fdfs-db` database by itself (no id in `wrangler.jsonc`). Then `npm run db:migrate:remote`, `wrangler secret put AUTH_SECRET`, `npm run db:seed-admin -- <email> <password> --remote`, run while logged into the same Cloudflare account as the Worker.
- **/login:** admins go to `/admin`, owners to `/owner`.
- **/admin:** click analytics (from `/api/click`), owner accounts and theatre assignment, all owner showtimes, a table browser with edit and delete, and an SQL console (every statement is audit-logged).
- **/owner:** owners add showtimes (several times, repeated for up to 30 days), prices and extra movies for theatres the admin assigned to them.
- Schema: `db/migrations/0001_init.sql`.


## Visitor accounts (Postgres)

Separate from the admin/owner backend above (that one runs on Cloudflare D1). Visitors can create a free account so the
movies and theatres they save with the heart button follow them across devices.

- **Switch on:** set `DATABASE_URL` (any Postgres connection string) and `AUTH_SECRET` (32+ random characters) in the host's
  environment variables, then redeploy. With either missing, the feature is hidden and saved items stay in the browser.
- **Tables** (`members`, `member_saved`, `member_login_attempts`) are created automatically on first use: see `lib/accounts/db.ts`.
- **How it works:** email + password (scrypt hash, `lib/accounts/auth.ts`), signed httpOnly session cookie `fdfs_member` (30 days),
  readable marker cookie `fdfs_m`. Pages: `/account`, `/account/sign-in`, `/account/sign-up`. Saved items sync through `/api/saved`.
- **Guests:** hearts still work with no account (localStorage). After a guest's first save they are offered an account once per
  visit; on sign-in what the browser had saved is merged into the account, and on sign-out the browser copy is cleared.
- **Not built yet:** email verification and "forgot password" (both need an email-sending service), social sign-in.
