import { deleteAccount, forgotPassword, resetPassword, signIn, signOut, signUp, type FormState } from "@/lib/accounts/flows";

export const dynamic = "force-dynamic";

const ACTIONS: Record<string, (body: Record<string, unknown>) => Promise<FormState>> = {
  "sign-up": signUp,
  "sign-in": signIn,
  "sign-out": signOut,
  delete: deleteAccount,
  forgot: forgotPassword,
  reset: resetPassword,
};

/**
 * Sign up, sign in, sign out and delete, as plain JSON endpoints (not Server Actions): a Server Action that sets a cookie makes Next
 * re-render the page it was called from, which fights the full-page navigation the forms do afterwards.
 */
export async function POST(req: Request, { params }: { params: Promise<{ action: string }> }) {
  const run = ACTIONS[(await params).action];
  const origin = req.headers.get("origin");
  if (!run || !origin || new URL(origin).host !== new URL(req.url).host) return Response.json({ error: "Forbidden." }, { status: 403 });
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") return Response.json({ error: "Bad request." }, { status: 400 });
  return Response.json(await run(body), { headers: { "Cache-Control": "private, no-store" } });
}
