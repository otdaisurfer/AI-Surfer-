import { VIDEO_SECURITY_HEADERS, buildRangedMediaResponse, contentTypeFor } from "./byte-range";

interface AssetFetcher {
  fetch(input: Request | string | URL): Promise<Response>;
}

interface VideoContext {
  request: Request;
  env: { ASSETS: AssetFetcher };
}

const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 180;
const MAX_IN_FLIGHT = 8;

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();
const knownSizes = new Map<string, number>();
let inFlight = 0;

export function resetVideoGuardsForTests() {
  rateBuckets.clear();
  knownSizes.clear();
  inFlight = 0;
}

function clientKey(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

function allowRequest(request: Request, now = Date.now()): { allowed: boolean; retryAfter: number } {
  if (inFlight >= MAX_IN_FLIGHT) return { allowed: false, retryAfter: 1 };

  const key = clientKey(request);
  const existing = rateBuckets.get(key);
  if (!existing || now >= existing.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { allowed: true, retryAfter: 1 };
  }
  if (existing.count >= RATE_LIMIT) {
    return { allowed: false, retryAfter: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)) };
  }
  existing.count += 1;
  return { allowed: true, retryAfter: 1 };
}

function limited(retryAfter: number): Response {
  return new Response(JSON.stringify({ error: "Too many video requests. Please try again shortly." }), {
    status: 429,
    headers: {
      ...VIDEO_SECURITY_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      "Retry-After": String(retryAfter),
      "Cache-Control": "no-store",
    },
  });
}

export async function handleVideoRequest(request: Request, fetchAsset: (request: Request) => Promise<Response>): Promise<Response> {
  const method = request.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    return new Response("Method not allowed.", { status: 405, headers: VIDEO_SECURITY_HEADERS });
  }

  const url = new URL(request.url);
  if (!url.pathname.startsWith("/videos/")) {
    return new Response("Not found.", { status: 404, headers: VIDEO_SECURITY_HEADERS });
  }

  const limit = allowRequest(request);
  if (!limit.allowed) return limited(limit.retryAfter);

  inFlight += 1;
  try {
    const fetched = await fetchAsset(new Request(`${url.origin}${url.pathname}`, { method: "GET" }));
    const known = knownSizes.get(url.pathname);
    const asset = known && !fetched.headers.get("content-length")
      ? new Response(fetched.body, {
          status: fetched.status,
          statusText: fetched.statusText,
          headers: { ...Object.fromEntries(fetched.headers.entries()), "content-length": String(known) },
        })
      : fetched;
    if (!asset.ok) {
      const headers = new Headers(asset.headers);
      for (const [name, value] of Object.entries(VIDEO_SECURITY_HEADERS)) headers.set(name, value);
      return new Response(asset.body, { status: asset.status, statusText: asset.statusText, headers });
    }
    const contentType = asset.headers.get("content-type") || contentTypeFor(url.pathname);
    const response = await buildRangedMediaResponse(request, asset, contentType);
    const learned = Number(response.headers.get("x-aisurfer-media-size") ?? "");
    if (Number.isInteger(learned) && learned > 0) knownSizes.set(url.pathname, learned);
    response.headers.delete("x-aisurfer-media-size");
    return response;
  } finally {
    inFlight -= 1;
  }
}

export const onRequest = async (context: VideoContext): Promise<Response> =>
  handleVideoRequest(context.request, (assetRequest) => context.env.ASSETS.fetch(assetRequest));
