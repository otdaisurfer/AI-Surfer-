import { clearToolkitGrant, hasToolkitGrantKey, issueToolkitGrant, type ToolkitGrantEnv } from "./toolkitGrant";
import { validCheckoutSessionId } from "./toolkitPurchase";
import type { BuyerEnv } from "./toolkitBuyerRecovery";
import { toolkitStorageConfigured } from "./toolkitPrivateStorage";

export interface ToolkitLandingEnv extends ToolkitGrantEnv, BuyerEnv {}
export function isToolkitDeliveryPath(path: string): boolean {
  return ["/toolkit-download", "/toolkit-access"].includes(path.replace(/\/$/, ""));
}

/** Stripe's initial return is handled before any HTML or analytics loads. */
export async function handleToolkitLanding(request: Request, env: ToolkitLandingEnv): Promise<Response | null> {
  const url = new URL(request.url);
  if (!isToolkitDeliveryPath(url.pathname) || !url.searchParams.has("session_id")) return null;
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const ids = url.searchParams.getAll("session_id");
  url.searchParams.delete("session_id");
  const headers = new Headers({
    Location: url.toString(),
    "Cache-Control": "private, no-store",
    "CDN-Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
    "X-Robots-Tag": "noindex, nofollow",
  });
  if (request.method === "HEAD") return new Response(null, { status: 303, headers });
  // This cookie is only a sealed receipt reference, NEVER purchase or identity proof.
  // No Stripe query, durable entitlement or file access happens on a GET.
  let grant = clearToolkitGrant();
  if (ids.length === 1 && validCheckoutSessionId(ids[0]) && hasToolkitGrantKey(env) && toolkitStorageConfigured(env)) {
    try { grant = await issueToolkitGrant(ids[0], env); } catch { /* fail closed */ }
  }
  headers.set("Set-Cookie", grant);
  return new Response(null, { status: 303, headers });
}
