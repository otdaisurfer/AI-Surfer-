const ALIAS_HOSTS = new Set(["otdaisurfer.surf", "www.otdaisurfer.surf"]);

interface MiddlewareContext {
  request: Request;
  next: () => Promise<Response>;
}

/** Send the old hostname to the live site, keeping path and query string. */
export function redirectAliasHost(request: Request): Response | null {
  const url = new URL(request.url);
  if (!ALIAS_HOSTS.has(url.hostname.toLowerCase())) return null;
  url.protocol = "https:";
  url.hostname = "aisurfer.surf";
  url.port = "";
  return Response.redirect(url.toString(), 301);
}

export const onRequest = (context: MiddlewareContext): Promise<Response> | Response => {
  return redirectAliasHost(context.request) ?? context.next();
};
