import {
  declaredContentPath,
  isAppRoute,
  isStaticAssetPath,
  samePath,
} from "./app-routes";
import { notFoundResponse } from "./not-found-page";
import { isToolkitDeliveryPath } from "./api/toolkitLanding";
import { isBlockedPaidToolkitPdf } from "../src/pages/toolkit/toolkitPdfAccess";

type Next = (request?: Request) => Promise<Response>;
type SpaFallback = () => Promise<Response>;

function isServedDocument(html: string): boolean {
  return /<html[\s>]/i.test(html) || /<body[\s>]/i.test(html) || /id="root"/.test(html);
}

/** True when a 200 body is the homepage or empty SPA shell served for a different URL. */
export function isWrongShell(html: string, pathname: string): boolean {
  const declared = declaredContentPath(html);
  if (declared !== null) return !samePath(declared, pathname);
  if (samePath(pathname, "/")) return false;
  if (/<link\s+rel="canonical"\s+href="https:\/\/aisurfer\.surf\/"\s*\/?>/i.test(html)) return true;
  return /<div id="root">\s*<\/div>/.test(html) && /type="module"/.test(html);
}

export async function handleRouteStatus(
  request: Request,
  next: Next,
  spaFallback?: SpaFallback,
  fetchHeadDocument?: Next,
): Promise<Response> {
  const pathname = new URL(request.url).pathname;
  const method = request.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD") return next();
  if (pathname === "/api" || pathname.startsWith("/api/")) return next();

  const finish = (result: Response) => {
    // A checkout reference or order ID can be present even before sign-in.
    const delivery = isToolkitDeliveryPath(pathname)
      || /^\/audit\/(?:success|intake|report\/[^/]+)\/?$/i.test(pathname);
    if (method !== "HEAD" && !delivery) return result;
    const headers = new Headers(result.headers);
    if (delivery) {
      headers.set("Cache-Control", "private, no-store");
      headers.set("CDN-Cache-Control", "no-store");
      headers.set("Referrer-Policy", "no-referrer");
      headers.set("X-Robots-Tag", "noindex, nofollow");
    }
    return new Response(method === "HEAD" ? null : result.body, {
      status: result.status,
      statusText: result.statusText,
      headers,
    });
  };

  if (isBlockedPaidToolkitPdf(pathname)) return finish(notFoundResponse());

  const url = new URL(request.url);
  const legacyPath = pathname.replace(/\/$/, "");
  // Retired purchase URL reported by Search Console. Support handles billing,
  // downloads and purchase recovery without granting access or starting checkout.
  // Keep this exact and production-host scoped; do not forward old query tokens.
  if (
    legacyPath === "/purchases" &&
    (url.host === "aisurfer.surf" || url.host === "www.aisurfer.surf")
  ) {
    return new Response(null, {
      status: 302,
      headers: {
        Location: "https://aisurfer.surf/support#purchase-help",
        "Cache-Control": "private, no-store",
        "CDN-Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
      },
    });
  }
  if (legacyPath === "/reviews" || legacyPath === "/home") {
    url.pathname = legacyPath === "/reviews" ? "/pricing" : "/";
    return Response.redirect(url.toString(), 301);
  }

  let response = await next();

  if (isStaticAssetPath(pathname)) {
    return finish(response.status === 404 ? notFoundResponse() : response);
  }

  // A successful HEAD has no body. Read the static GET document before checking for a fallback shell.
  if (method === "HEAD" && response.status === 200 && fetchHeadDocument) {
    response = await fetchHeadDocument();
  }

  if (response.status === 200) {
    const body = await response.clone().text();
    if (isWrongShell(body, pathname)) {
      return finish(isAppRoute(pathname) ? await appShell(spaFallback) : notFoundResponse());
    }
    if (isServedDocument(body) || isAppRoute(pathname)) return finish(response);
    return finish(notFoundResponse());
  }

  if (response.status === 404 && isAppRoute(pathname)) return finish(await appShell(spaFallback));
  if (response.status === 404) return finish(notFoundResponse());
  return finish(response);
}

async function appShell(spaFallback?: SpaFallback): Promise<Response> {
  if (!spaFallback) return notFoundResponse();
  const shell = await spaFallback();
  return shell.status === 200 ? shell : notFoundResponse();
}
