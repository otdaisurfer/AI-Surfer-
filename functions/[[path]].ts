interface AssetFetcher {
  fetch(input: Request | string | URL): Promise<Response>;
}

interface PagesContext {
  request: Request;
  next: () => Promise<Response>;
  env: {
    ASSETS: AssetFetcher;
    STRIPE_SECRET_KEY?: string;
    TOOLKIT_GRANT_SECRET?: string;
    SUPABASE_URL?: string;
    SUPABASE_ANON_KEY?: string;
    SUPABASE_SERVICE_ROLE_KEY?: string;
    TOOLKIT_PDF_SHA256?: string;
  };
}

import { handleToolkitLanding } from "./api/toolkitLanding";
import { handleRouteStatus } from "./route-status";

const SPA_SHELL_PATH = "/_shell.html";

function fetchSpaShell(context: PagesContext): Promise<Response> {
  const shellUrl = new URL(context.request.url);
  shellUrl.pathname = SPA_SHELL_PATH;
  shellUrl.search = "";
  shellUrl.hash = "";

  return context.env.ASSETS.fetch(new Request(shellUrl.toString(), { method: "GET" }));
}

export const onRequest = async (context: PagesContext): Promise<Response> => {
  const toolkitReturn = await handleToolkitLanding(context.request, context.env);
  if (toolkitReturn) return toolkitReturn;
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
