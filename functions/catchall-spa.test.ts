import { describe, expect, it, vi } from "vitest";
import { onRequest } from "./[[path]]";

function request(path: string) {
  return new Request(`https://aisurfer.surf${path}`);
}

describe("Pages catch-all SPA fallback", () => {
  it.each(["/wave-audit", "/audit/checkout", "/toolkit", "/toolkit-access"])(
    "serves the app shell when known React route %s misses the static asset server",
    async (path) => {
      const next = vi.fn(async () => new Response("asset not found", { status: 404 }));
      const assetFetch = vi.fn(async () =>
        new Response("app shell", {
          status: 200,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        }),
      );

      const response = await onRequest({
        request: request(path),
        next,
        env: { ASSETS: { fetch: assetFetch } },
      });

      expect(response.status).toBe(200);
      expect(await response.text()).toBe("app shell");
      expect(assetFetch).toHaveBeenCalledOnce();

      const input = assetFetch.mock.calls[0]?.[0];
      const shellUrl = input instanceof Request ? input.url : String(input);
      expect(new URL(shellUrl).pathname).toBe("/_shell.html");
    },
  );
});


describe("Pages HEAD validation", () => {
  it.each(["/blog/christmas-edition/", "/blog/charleston-small-business-chatgpt-google-ai-overviews/", "/blog/building-ai-surfer-one-wave-at-a-time-episode-3/"])("validates a bodyless HEAD response using GET for %s", async (path) => {
    const next = vi.fn(async () => new Response(null, { status: 200 }));
    const assetFetch = vi.fn(async (input: Request) => {
      expect(input.method).toBe("GET");
      expect(new URL(input.url).pathname).toBe(path);
      return new Response(`<html><head><meta name="aisurfer-path" content="${path}"></head><body>Article</body></html>`, {headers:{"Content-Type":"text/html", "ETag":"article-version"}});
    });
    const response = await onRequest({request:new Request(`https://aisurfer.surf${path}`, {method:"HEAD"}), next, env:{ASSETS:{fetch:assetFetch}}});
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("");
    expect(response.headers.get("ETag")).toBe("article-version");
    expect(assetFetch).toHaveBeenCalledOnce();
  });
  it("keeps a homepage fallback for an unknown HEAD path as 404", async () => {
    const assetFetch = vi.fn(async () => new Response('<html><head><meta name="aisurfer-path" content="/"></head><body>Home</body></html>'));
    const response=await onRequest({request:new Request("https://aisurfer.surf/unknown-article",{method:"HEAD"}),next:async()=>new Response(null),env:{ASSETS:{fetch:assetFetch}}});
    expect(response.status).toBe(404);
    expect(await response.text()).toBe("");
    expect(assetFetch).toHaveBeenCalledOnce();
  });
  it("does not convert API HEAD requests into GET", async () => {
    const next=vi.fn(async()=>new Response(null,{status:204}));const assetFetch=vi.fn();
    const response=await onRequest({request:new Request("https://aisurfer.surf/api/example",{method:"HEAD"}),next,env:{ASSETS:{fetch:assetFetch}}});
    expect(response.status).toBe(204);expect(next).toHaveBeenCalledOnce();expect(assetFetch).not.toHaveBeenCalled();
  });
});
