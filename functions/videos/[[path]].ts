import { VIDEO_SECURITY_HEADERS, buildRangedMediaResponse, contentTypeFor } from "./byte-range";

interface AssetFetcher {
  fetch(input: Request | string | URL): Promise<Response>;
}

interface VideoContext {
  request: Request;
  env: { ASSETS: AssetFetcher };
}

function withSecurity(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(VIDEO_SECURITY_HEADERS)) headers.set(name, value);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function loadAsset(url: URL, assets: AssetFetcher): Promise<Response> {
  const cacheKey = new Request(`${url.origin}${url.pathname}`, { method: "GET" });
  const cache = typeof caches === "undefined" ? undefined : caches.default;
  if (cache) {
    const hit = await cache.match(cacheKey);
    if (hit) return hit;
  }

  const asset = await assets.fetch(cacheKey);
  if (asset.ok && cache) {
    try {
      await cache.put(cacheKey, asset.clone());
    } catch {
      // A cache miss still has the asset body, so playback can continue.
    }
  }
  return asset;
}

export const onRequest = async (context: VideoContext): Promise<Response> => {
  const method = context.request.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    return new Response("Method not allowed.", { status: 405, headers: VIDEO_SECURITY_HEADERS });
  }

  const url = new URL(context.request.url);
  if (!url.pathname.startsWith("/videos/")) {
    return new Response("Not found.", { status: 404, headers: VIDEO_SECURITY_HEADERS });
  }

  const asset = await loadAsset(url, context.env.ASSETS);
  if (!asset.ok) return withSecurity(asset);

  const bytes = new Uint8Array(await asset.arrayBuffer());
  const contentType = asset.headers.get("content-type") || contentTypeFor(url.pathname);
  return buildRangedMediaResponse(context.request, bytes, contentType);
};
