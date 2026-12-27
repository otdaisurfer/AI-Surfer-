/** Local integration candidate. Never treats a receipt cookie as authentication. */
import { type EntitlementStore, type Providers } from "./toolkitBuyerRecovery";
import { createToolkitEntitlementStore } from "./toolkitEntitlementStore";
import { toolkitStorageConfigured } from "./toolkitPrivateStorage";
import type { ToolkitLandingEnv } from "./toolkitLanding";
export interface ToolkitRouteDeps { store: EntitlementStore; providers: Providers }

export function authFrom(request: Request): string | null {
  const header = request.headers.get("Authorization") ?? "";
  const match = /^Bearer ([^\s,]{1,8192})$/.exec(header);
  return match?.[1] ?? null;
}
export function toolkitRoutesConfigured(env: ToolkitLandingEnv): boolean {
  return toolkitStorageConfigured(env) && Boolean(env.STRIPE_SECRET_KEY && env.SUPABASE_ANON_KEY);
}
export function routeDeps(env: ToolkitLandingEnv, injected?: ToolkitRouteDeps): ToolkitRouteDeps {
  if (injected) return injected;
  return { store: createToolkitEntitlementStore(env), providers: { auth: fetch, stripe: fetch, storage: fetch } };
}
export function privateHeaders(contentType: string): Headers {
  return new Headers({ "Content-Type": contentType, "Cache-Control": "private, no-store",
    "CDN-Cache-Control":"no-store", "Vary":"Authorization, Cookie", "X-Content-Type-Options":"nosniff",
    "Referrer-Policy":"no-referrer", "X-Robots-Tag":"noindex, nofollow" });
}
