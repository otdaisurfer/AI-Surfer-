import { clearToolkitGrant, hasToolkitGrantKey, readToolkitGrant } from "./toolkitGrant";
import { recoverFromVerifiedReceipt, verifiedRecoveredEdition } from "./toolkitBuyerRecovery";
import { authFrom, privateHeaders, routeDeps, toolkitRoutesConfigured, type ToolkitRouteDeps } from "./toolkitRouteAuth";
import type { ToolkitLandingEnv } from "./toolkitLanding";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: privateHeaders("application/json; charset=utf-8") });
}
export async function handleToolkitSession(request: Request, env: ToolkitLandingEnv, injected?: ToolkitRouteDeps) {
  if (request.method !== "GET" && request.method !== "POST") {
    const r = json({ verified:false },405); r.headers.set("Allow","GET, POST"); return r;
  }
  const url = new URL(request.url);
  if (url.search) return json({ verified:false },400);
  const token = authFrom(request);
  if (!token) return json({ verified:false },401);
  if (!toolkitRoutesConfigured(env)) return json({ verified:false, code:"not_configured" },503);
  try {
    const deps = routeDeps(env,injected);
    if (request.method === "POST") {
      // This is the only browser-driven claim path, using an encrypted receipt
      // reference AND independently verified Supabase identity + Stripe evidence.
      // No body, email, user id, payment/session ID or file selector is accepted.
      if (request.headers.get("Origin") !== url.origin || request.body !== null)
        return json({ verified:false },403);
      if (!hasToolkitGrantKey(env)) return json({verified:false,code:"not_configured"},503);
      const sessionId = await readToolkitGrant(request,env);
      if (!sessionId) return json({ verified:false, code:"receipt_recovery_required" },409);
      if (!await recoverFromVerifiedReceipt(token,sessionId,env,deps.store,deps.providers))
        return json({ verified:false, code:"receipt_recovery_required" },403);
      const response=json({ verified:true });
      response.headers.set("Set-Cookie",clearToolkitGrant());
      return response;
    }
    // Existing verified buyers need no receipt cookie, no redirect and no repurchase.
    const edition = await verifiedRecoveredEdition(token,env,deps.store,deps.providers);
    return edition ? json({verified:true,edition}) : json({verified:false,code:"receipt_recovery_required"},403);
  } catch { return json({verified:false},503); }
}
export const onRequest: PagesFunction<ToolkitLandingEnv> = context => handleToolkitSession(context.request, context.env);
