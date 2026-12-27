/** Isolated, OFF by default. Do not enable before PostgreSQL/owner and abuse-control review. */
import { recoverFromApprovedSupportCase, type Providers } from "./toolkitBuyerRecovery.ts";
import { boundedJson, createToolkitSupportCaseStore } from "./toolkitSupportCaseStore.ts";
import { authFrom, privateHeaders, toolkitRoutesConfigured } from "./toolkitRouteAuth.ts";
import type { ToolkitLandingEnv } from "./toolkitLanding.ts";

export interface SupportRedeemEnv extends ToolkitLandingEnv { TOOLKIT_SUPPORT_RECOVERY_ENABLED?: string }
type RedeemDeps = {providers:Providers; fetchDb:typeof fetch};
const CODE = /^[a-f0-9]{32}$/;
const json = (verified:boolean,status:number) => new Response(JSON.stringify({verified}),{status,headers:privateHeaders("application/json; charset=utf-8")});
export async function handleToolkitSupportRedeem(request:Request,env:SupportRedeemEnv,injected?:RedeemDeps) {
  if (request.method !== "POST") { const r=json(false,405);r.headers.set("Allow","POST");return r; }
  const url = new URL(request.url);
  if (url.search || request.headers.get("Origin") !== url.origin) return json(false,403);
  const token = authFrom(request);
  if (!token) return json(false,401);
  if (env.TOOLKIT_SUPPORT_RECOVERY_ENABLED !== "true" || !toolkitRoutesConfigured(env)) return json(false,503);
  if (request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json") return json(false,415);
  let body:unknown;
  try { body=await boundedJson(request.body,256); } catch { return json(false,400); }
  if (!body || Array.isArray(body) || typeof body!=="object" || Object.keys(body).length!==1 ||
    !("caseId" in body) || typeof body.caseId!=="string" || !CODE.test(body.caseId)) return json(false,400);
  try {
    const cases = createToolkitSupportCaseStore(env,injected?.fetchDb);
    const providers = injected?.providers ?? {auth:fetch,stripe:fetch,storage:fetch};
    const ok = await recoverFromApprovedSupportCase(token,body.caseId,env,providers,cases);
    return json(ok,ok?200:403);
  } catch { return json(false,503); }
}
export const onRequest:PagesFunction<SupportRedeemEnv> = context => handleToolkitSupportRedeem(context.request,context.env);
