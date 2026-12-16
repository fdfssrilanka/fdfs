import { accountsEnabled } from "@/lib/accounts/config";
import { endSession, getMember, type Member } from "@/lib/accounts/auth";
import { getSaved, isKind, mergeSaved, setSaved } from "@/lib/accounts/saved";

export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

/** The signed-in member, or the response to send instead. Writes also have to come from this site's own pages. */
async function who(req: Request, write: boolean): Promise<Member | Response> {
  if (!accountsEnabled()) return json({ error: "Accounts are not switched on." }, 404);
  if (write) {
    const origin = req.headers.get("origin");
    if (!origin || new URL(origin).host !== new URL(req.url).host) return json({ error: "Forbidden." }, 403);
  }
  try {
    const m = await getMember();
    if (m) return m;
    await endSession(); // a stale or forged cookie: clear it so the browser stops asking
    return json({ error: "Not signed in." }, 401);
  } catch {
    return json({ error: "Accounts are unavailable right now." }, 503);
  }
}

/** Everything the signed-in member has saved. */
export async function GET(req: Request) {
  const m = await who(req, false);
  if (m instanceof Response) return m;
  try {
    return json({ name: m.name, ...(await getSaved(m.id)) });
  } catch {
    return json({ error: "Accounts are unavailable right now." }, 503);
  }
}

/** Save or unsave one item: { kind: "movie" | "theatre", id, on: boolean }. */
export async function POST(req: Request) {
  const m = await who(req, true);
  if (m instanceof Response) return m;
  const b = (await req.json().catch(() => null)) as { kind?: unknown; id?: unknown; on?: unknown } | null;
  if (!b || !isKind(b.kind) || typeof b.id !== "string" || typeof b.on !== "boolean") return json({ error: "Bad request." }, 400);
  try {
    return (await setSaved(m.id, b.kind, b.id, b.on)) ? json({ ok: true }) : json({ error: "Unknown item." }, 400);
  } catch {
    return json({ error: "Accounts are unavailable right now." }, 503);
  }
}

/** Right after sign-in: add what this browser had saved to the account, and return the combined lists. */
export async function PUT(req: Request) {
  const m = await who(req, true);
  if (m instanceof Response) return m;
  const b = (await req.json().catch(() => null)) as { movie?: unknown; theatre?: unknown } | null;
  if (!b) return json({ error: "Bad request." }, 400);
  try {
    return json({ name: m.name, ...(await mergeSaved(m.id, b)) });
  } catch {
    return json({ error: "Accounts are unavailable right now." }, 503);
  }
}
