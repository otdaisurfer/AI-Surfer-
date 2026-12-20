import { toolkitFileFor } from "../../src/pages/toolkit/toolkitPdfAccess";
import { toolkitClientKey, verifyToolkitPurchase, type ToolkitPurchaseEnv } from "./toolkitPurchase";

interface AssetBinding {
  fetch(input: Request | string): Promise<Response>;
}

export interface ToolkitPdfEnv extends ToolkitPurchaseEnv {
  ASSETS?: AssetBinding;
}

function denied(status = 404, message = "Not found") {
  return new Response(message, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "text/plain; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

export async function handleToolkitPdf(
  request: Request,
  env: ToolkitPdfEnv,
  fetchStripe: typeof fetch = fetch,
) {
  const method = request.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    return new Response("Method not allowed", {
      status: 405,
      headers: { Allow: "GET, HEAD", "Cache-Control": "no-store" },
    });
  }

  const url = new URL(request.url);
  if (url.searchParams.has("token")) return denied();

  const file = toolkitFileFor(url.searchParams.get("file"));
  if (!file || !env.ASSETS) return denied();

  const purchase = await verifyToolkitPurchase(url.searchParams.get("session_id"), env, fetchStripe, toolkitClientKey(request));
  if (!purchase.ok) return denied(purchase.status, purchase.error);

  const assetUrl = new URL(file.assetPath, request.url);
  assetUrl.search = "";
  const asset = await env.ASSETS.fetch(new Request(assetUrl.toString(), { method: "GET" }));
  if (!asset.ok) return denied();

  const headers = new Headers();
  headers.set("Content-Type", "application/pdf");
  headers.set("Content-Disposition", `attachment; filename="${file.fileName}"`);
  headers.set("Cache-Control", "private, no-store");
  headers.set("CDN-Cache-Control", "no-store");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Robots-Tag", "noindex, nofollow");
  const length = asset.headers.get("Content-Length");
  if (length) headers.set("Content-Length", length);

  if (method === "HEAD") return new Response(null, { status: 200, headers });
  return new Response(asset.body, { status: 200, headers });
}

export const onRequest: PagesFunction<ToolkitPdfEnv> = (context) =>
  handleToolkitPdf(context.request, context.env);
