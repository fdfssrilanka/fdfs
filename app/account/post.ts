import type { FormState } from "@/lib/accounts/flows";

/** Calls one of the /api/account endpoints and returns what the forms need to show. */
export async function post(action: "sign-up" | "sign-in" | "sign-out" | "delete" | "forgot" | "reset", body: Record<string, unknown> = {}): Promise<FormState> {
  try {
    const res = await fetch(`/api/account/${action}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return (await res.json()) as FormState;
  } catch {
    return { error: "Couldn't reach the server. Check your connection and try again." };
  }
}
