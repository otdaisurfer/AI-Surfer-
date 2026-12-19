import {
  TOOLKIT_PDF_ASSET_PATH,
  TOOLKIT_PDF_FILE_NAME,
  TOOLKIT_PDF_TOKEN,
} from "../../src/pages/toolkit/toolkitPdfAccess";

interface AssetBinding {
  fetch(input: Request | string): Promise<Response>;
}

export interface ToolkitPdfEnv {
  ASSETS?: AssetBinding;
}

function denied() {
  return new Response("Not found", {
    status: 404,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

export async function handleToolkitPdf(request: Request, env: ToolkitPdfEnv) {
  const method = request.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    return new Response("Method not allowed", {
      status: 405,
      headers: { Allow: "GET, HEAD", "Cache-Control": "no-store" },
    });
  }

  const token = new URL(request.url).searchParams.get("token");
  if (token !== TOOLKIT_PDF_TOKEN || !env.ASSETS) return denied();

  const assetUrl = new URL(TOOLKIT_PDF_ASSET_PATH, request.url);
  assetUrl.search = "";
  const asset = await env.ASSETS.fetch(new Request(assetUrl.toString(), { method: "GET" }));
  if (!asset.ok) return denied();

  const headers = new Headers();
  headers.set("Content-Type", "application/pdf");
  headers.set("Content-Disposition", `attachment; filename="${TOOLKIT_PDF_FILE_NAME}"`);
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
