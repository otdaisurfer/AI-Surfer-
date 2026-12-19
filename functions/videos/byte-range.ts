export const VIDEO_SECURITY_HEADERS: Record<string, string> = {
  "Content-Security-Policy":
    "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' 'unsafe-inline' https://js.stripe.com https://www.googletagmanager.com https://www.google-analytics.com https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: blob: https:; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.stripe.com https://checkout.stripe.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://analytics.google.com https://www.google.com https://stats.g.doubleclick.net https://cloudflareinsights.com; frame-src 'self' https://checkout.stripe.com https://js.stripe.com https://fossil-carob-411.notion.site; media-src 'self' blob: https:; worker-src 'self' blob:; manifest-src 'self'; upgrade-insecure-requests;",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};

export function contentTypeFor(pathname: string): string {
  const path = pathname.toLowerCase();
  if (path.endsWith(".mp4")) return "video/mp4";
  if (path.endsWith(".webm")) return "video/webm";
  if (path.endsWith(".vtt")) return "text/vtt; charset=utf-8";
  if (path.endsWith(".jpg") || path.endsWith(".jpeg")) return "image/jpeg";
  if (path.endsWith(".png")) return "image/png";
  return "application/octet-stream";
}

export function parseByteRange(header: string, size: number): { start: number; end: number } | null {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header.trim());
  if (!match || size <= 0) return null;
  const startText = match[1] ?? "";
  const endText = match[2] ?? "";
  if (!startText && !endText) return null;

  if (!startText) {
    const suffix = Number(endText);
    if (!Number.isInteger(suffix) || suffix <= 0) return null;
    const length = Math.min(suffix, size);
    return { start: size - length, end: size - 1 };
  }

  const start = Number(startText);
  const requestedEnd = endText ? Number(endText) : size - 1;
  if (!Number.isInteger(start) || !Number.isInteger(requestedEnd)) return null;
  if (start < 0 || start >= size || requestedEnd < start) return null;
  return { start, end: Math.min(requestedEnd, size - 1) };
}

export function mediaHeaders(contentType: string, extra?: HeadersInit): Headers {
  const headers = new Headers(VIDEO_SECURITY_HEADERS);
  headers.set("Accept-Ranges", "bytes");
  headers.set("Content-Type", contentType);
  headers.set("Cache-Control", "public, max-age=3600");
  if (extra) new Headers(extra).forEach((value, name) => headers.set(name, value));
  return headers;
}

export async function readByteRange(body: ReadableStream<Uint8Array>, start: number, end: number): Promise<Uint8Array> {
  const reader = body.getReader();
  const length = end - start + 1;
  const out = new Uint8Array(length);
  let filled = 0;
  let position = 0;

  try {
    while (filled < length) {
      const { done, value } = await reader.read();
      if (done || !value) break;
      const chunkStart = position;
      position += value.byteLength;
      const takeFrom = Math.max(chunkStart, start);
      const takeTo = Math.min(position, end + 1);
      if (takeTo > takeFrom) {
        const localFrom = takeFrom - chunkStart;
        const localTo = takeTo - chunkStart;
        out.set(value.subarray(localFrom, localTo), filled);
        filled += localTo - localFrom;
      }
      if (position > end) break;
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }

  return out.subarray(0, filled);
}

export async function buildRangedMediaResponse(
  request: Request,
  asset: Response,
  contentType: string,
): Promise<Response> {
  const method = request.method.toUpperCase();
  const sizeHeader = Number(asset.headers.get("content-length") ?? "");
  const size = Number.isInteger(sizeHeader) && sizeHeader >= 0 ? sizeHeader : null;
  const range = request.headers.get("Range");

  if (!range || size === null) {
    if (method === "HEAD") await asset.body?.cancel().catch(() => undefined);
    const headers = mediaHeaders(contentType);
    if (size !== null) headers.set("Content-Length", String(size));
    return new Response(method === "HEAD" ? null : asset.body, { status: asset.status, headers });
  }

  const parsed = parseByteRange(range, size);
  if (!parsed) {
    await asset.body?.cancel().catch(() => undefined);
    const headers = mediaHeaders(contentType, { "Content-Range": `bytes */${size}` });
    return new Response(null, { status: 416, headers });
  }

  const headers = mediaHeaders(contentType, {
    "Content-Range": `bytes ${parsed.start}-${parsed.end}/${size}`,
    "Content-Length": String(parsed.end - parsed.start + 1),
  });
  if (method === "HEAD" || !asset.body) {
    await asset.body?.cancel().catch(() => undefined);
    return new Response(null, { status: 206, headers });
  }

  if (parsed.start === 0 && parsed.end === size - 1) {
    return new Response(asset.body, { status: 206, headers });
  }

  const slice = await readByteRange(asset.body, parsed.start, parsed.end);
  headers.set("Content-Length", String(slice.byteLength));
  return new Response(slice, { status: 206, headers });
}
