import { toolkitClientKey, verifyToolkitPurchase, type ToolkitPurchaseEnv } from "./toolkitPurchase";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    },
  });
}

export async function handleToolkitSession(
  request: Request,
  env: ToolkitPurchaseEnv,
  fetchStripe: typeof fetch = fetch,
) {
  if (request.method !== "GET") return json({ ok: false, error: "Method not allowed." }, 405);

  const sessionId = new URL(request.url).searchParams.get("session_id");
  const result = await verifyToolkitPurchase(sessionId, env, fetchStripe, toolkitClientKey(request));
  if (!result.ok) {
    return json({ ok: false, verified: false, code: result.code, error: result.error }, result.status);
  }
  return json({ ok: true, verified: true, sessionId: result.sessionId });
}

export const onRequestGet: PagesFunction<ToolkitPurchaseEnv> = (context) =>
  handleToolkitSession(context.request, context.env);
