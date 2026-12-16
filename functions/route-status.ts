import {
  declaredContentPath,
  isAppRoute,
  isStaticAssetPath,
  samePath,
} from "./app-routes";
import { notFoundResponse } from "./not-found-page";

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
): Promise<Response> {
  const pathname = new URL(request.url).pathname;
  const method = request.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD") return next();
  if (pathname === "/api" || pathname.startsWith("/api/")) return next();

  // Cloudflare Pages serves HEAD with an empty body. Classify that request with
  // the same GET document so /blog and /episodes do not become 404s.
  if (method === "HEAD") {
    const getRequest = new Request(request.url, { method: "GET", headers: request.headers });
    const probed = await handleRouteStatus(getRequest, () => next(getRequest), spaFallback);
    const headers = new Headers(probed.headers);
    headers.delete("content-length");
    return new Response(null, {
      status: probed.status,
      statusText: probed.statusText,
      headers,
    });
  }

  const response = await next();
  const finish = (result: Response) => {
    if (method !== "HEAD") return result;
    return new Response(null, {
      status: result.status,
      statusText: result.statusText,
      headers: result.headers,
    });
  };

  if (isStaticAssetPath(pathname)) {
    return finish(response.status === 404 ? notFoundResponse() : response);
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
