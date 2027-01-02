import { describe, expect, it, vi } from "vitest";
import { onRequest } from "./[[path]]";

function request(path: string) {
  return new Request(`https://aisurfer.surf${path}`);
}

describe("Pages catch-all SPA fallback", () => {
  it.each(["/wave-audit", "/audit/checkout", "/wave-starter/checkout", "/toolkit/checkout", "/toolkit", "/toolkit-access", "/toolkit-download"])(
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


describe("Pages HEAD document validation", () => {
  it.each([
    "/blog/building-ai-surfer-one-wave-at-a-time-episode-1/",
    "/blog/building-ai-surfer-one-wave-at-a-time-episode-2/",
    "/blog/charleston-small-business-chatgpt-google-ai-overviews/",
    "/blog/what-does-an-aeo-audit-include-and-cost/",
    "/blog/how-to-check-if-chatgpt-mentions-your-business/",
    "/blog/how-to-get-ai-help-for-your-small-business/",
    "/charleston-ai-automation/",
  ])("validates a bodyless asset response for %s", async (path) => {
    const url = new URL(path, "https://aisurfer.surf");
    url.searchParams.set("utm_source", "test");
    const assetFetch = vi.fn(async (assetRequest: Request) => {
      expect(assetRequest.method).toBe("GET");
      expect(assetRequest.url).toBe(url.href);
      return new Response(
        `<html><head><meta name="aisurfer-path" content="${path}"></head><body>Article</body></html>`,
        { headers: { "Content-Type": "text/html", ETag: '"article"' } },
      );
    });
    const response = await onRequest({
      request: new Request(url, { method: "HEAD" }),
      next: async () => new Response(null, { status: 200 }),
      env: { ASSETS: { fetch: assetFetch } },
    });

    expect(response.status).toBe(200);
    expect(await response.text()).toBe("");
    expect(response.headers.get("Content-Type")).toBe("text/html");
    expect(response.headers.get("ETag")).toBe('"article"');
    expect(assetFetch).toHaveBeenCalledOnce();
  });

  it("keeps a homepage response for an unknown HEAD route as 404", async () => {
    const assetFetch = vi.fn(async () =>
      new Response('<html><head><meta name="aisurfer-path" content="/"></head></html>'),
    );
    const response = await onRequest({
      request: new Request("https://aisurfer.surf/missing-article", { method: "HEAD" }),
      next: async () => new Response(null, { status: 200 }),
      env: { ASSETS: { fetch: assetFetch } },
    });

    expect(response.status).toBe(404);
    expect(await response.text()).toBe("");
    expect(assetFetch).toHaveBeenCalledOnce();
  });

  it.each([
    ["/api/example", 200, {}],
    ["/BingSiteAuth.xml", 200, { "Content-Type": "application/xml" }],
    ["/products", 304, { ETag: '"products"' }],
    ["/products/", 308, { Location: "/products" }],
  ] as const)("keeps the %s HEAD response without a GET lookup", async (path, status, headers) => {
    const assetFetch = vi.fn();
    const response = await onRequest({
      request: new Request(`https://aisurfer.surf${path}`, { method: "HEAD" }),
      next: async () => new Response(null, { status, headers }),
      env: { ASSETS: { fetch: assetFetch } },
    });

    expect(response.status).toBe(status);
    for (const [name, value] of Object.entries(headers)) {
      expect(response.headers.get(name)).toBe(value);
    }
    expect(await response.text()).toBe("");
    expect(assetFetch).not.toHaveBeenCalled();
  });
});
