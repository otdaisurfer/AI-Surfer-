interface AssetFetcher {
  fetch(input: Request | string | URL): Promise<Response>;
}

interface PagesContext {
  request: Request;
  next: () => Promise<Response>;
  env: {
    ASSETS: AssetFetcher;
  };
}

import { handleRouteStatus } from "./route-status";

const SPA_SHELL_PATH = "/_shell.html";

function fetchSpaShell(context: PagesContext): Promise<Response> {
  const shellUrl = new URL(context.request.url);
  shellUrl.pathname = SPA_SHELL_PATH;
  shellUrl.search = "";
  shellUrl.hash = "";

  return context.env.ASSETS.fetch(new Request(shellUrl.toString(), { method: "GET" }));
}

export const onRequest = (context: PagesContext): Promise<Response> => {
  const method = context.request.method.toUpperCase();
  const next = (incoming?: Request) => {
    if (method === "HEAD" && incoming?.method === "GET") {
      return context.env.ASSETS.fetch(incoming);
    }
    return context.next();
  };

  return handleRouteStatus(
    context.request,
    next,
    () => fetchSpaShell(context),
    () => context.env.ASSETS.fetch(new Request(context.request.url, { method: "GET" })),
  );
};
