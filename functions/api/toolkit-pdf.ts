import { COMPLETE_PDF_FILENAME } from "./toolkitPrivateStorage";
import { readRecoveredToolkit } from "./toolkitBuyerRecovery";
import { authFrom, privateHeaders, routeDeps, toolkitRoutesConfigured, type ToolkitRouteDeps } from "./toolkitRouteAuth";
import type { ToolkitLandingEnv } from "./toolkitLanding";

export interface ToolkitPdfEnv extends ToolkitLandingEnv {}
function denied(status=404,method="GET") {
  return new Response(method==="HEAD" ? null : "Toolkit download unavailable", {status,headers:privateHeaders("text/plain; charset=utf-8")});
}
export async function handleToolkitPdf(request: Request, env: ToolkitPdfEnv, injected?: ToolkitRouteDeps) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    const response=denied(405,request.method);response.headers.set("Allow","GET, HEAD");return response;
  }
  const url=new URL(request.url);
  const files=url.searchParams.getAll("file");
  if (files.length!==1 || !["toolkit","bundle"].includes(files[0]) ||
      Array.from(url.searchParams.keys()).some(key=>key!=="file")) return denied(404,request.method);
  const token=authFrom(request);
  if (!token) return denied(401,request.method);
  if (!toolkitRoutesConfigured(env)) return denied(503,request.method);
  try {
    const deps=routeDeps(env,injected);
    const bytes=await readRecoveredToolkit(token,env,deps.store,deps.providers);
    if (!bytes) return denied(403,request.method);
    const headers=privateHeaders("application/pdf");
    headers.set("Content-Disposition",`attachment; filename="${COMPLETE_PDF_FILENAME}"`);
    headers.set("Content-Length",String(bytes.length));
    return new Response(request.method==="HEAD" ? null : bytes,{headers});
  } catch { return denied(503,request.method); }
}
export const onRequest: PagesFunction<ToolkitPdfEnv> = context => handleToolkitPdf(context.request, context.env);
