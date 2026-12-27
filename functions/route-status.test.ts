import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { NOT_FOUND_HTML } from "./not-found-page";
import { handleRouteStatus } from "./route-status";

function request(path: string) {
  return new Request(`https://aisurfer.surf${path}`);
}

function htmlResponse(body: string, status = 200) {
  return new Response(body, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

function documentFor(pathname: string, body = "article") {
  return htmlResponse(
    `<!doctype html><html><head><link rel="canonical" href="https://aisurfer.surf${pathname}"></head><body><article>${body}</article></body></html>`,
  );
}

function homeShell() {
  return htmlResponse(
    `<!doctype html><html><head><meta name="aisurfer-path" content="/" /><link rel="canonical" href="https://aisurfer.surf/"></head><body><div id="root"><h1>Home</h1></div><script type="module" src="/assets/app.js"></script></body></html>`,
  );
}

function publishedPages(dir: string, url: string): string[] {
  const paths: string[] = [];
  if (existsSync(`${dir}/index.html`)) paths.push(url);
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    paths.push(...publishedPages(`${dir}/${entry.name}`, `${url}${entry.name}/`));
  }
  return paths;
}

const publishedContent = [
  ...publishedPages("public/blog", "/blog/"),
  ...publishedPages("public/episodes", "/episodes/"),
];

describe("handleRouteStatus", () => {
  it.each([
    "https://www.aisurfer.surf/purchases",
    "https://aisurfer.surf/purchases",
    "https://www.aisurfer.surf/purchases/",
    "https://aisurfer.surf/purchases/?session_id=synthetic-test&next=https://example.invalid",
    "http://www.aisurfer.surf/purchases",
  ])("redirects only the retired purchase URL %s to canonical support", async (url) => {
    for (const method of ["GET", "HEAD"]) {
      const next = vi.fn(async () => homeShell());
      const response = await handleRouteStatus(new Request(url, { method }), next);
      expect(response.status).toBe(302);
      expect(response.headers.get("Location")).toBe("https://aisurfer.surf/support#purchase-help");
      expect(response.headers.get("Cache-Control")).toBe("private, no-store");
      expect(response.headers.get("CDN-Cache-Control")).toBe("no-store");
      expect(response.headers.get("Referrer-Policy")).toBe("no-referrer");
      expect(await response.text()).toBe("");
      expect(next).not.toHaveBeenCalled();
    }
  });

  it.each([
    "https://aisurfer.surf/purchases/history",
    "https://aisurfer.surf/purchases-extra",
    "https://aisurfer.surf/purchase",
    "https://aisurfer.surf/bronze",
    "https://preview.aisurferotd.pages.dev/purchases",
    "https://aisurfer.surf.example.invalid/purchases",
  ])("preserves real missing-route behavior for %s", async (url) => {
    const response = await handleRouteStatus(new Request(url), async () => homeShell());
    expect(response.status).toBe(404);
    expect(response.headers.has("Location")).toBe(false);
  });

  it("does not redirect non-read purchase requests", async () => {
    const next = vi.fn(async () => new Response("unchanged", { status: 405 }));
    const response = await handleRouteStatus(
      new Request("https://www.aisurfer.surf/purchases", { method: "POST" }),
      next,
    );
    expect(response.status).toBe(405);
    expect(next).toHaveBeenCalledOnce();
    expect(response.headers.has("Location")).toBe(false);
  });

  it("does not create a redirect loop at canonical support", async () => {
    const response = await handleRouteStatus(request("/support"), async () => documentFor("/support"));
    expect(response.status).toBe(200);
    expect(response.headers.has("Location")).toBe(false);
  });

  it.each([
    "/",
    "/pricing",
    "/services",
    "/privacy",
    "/terms",
    "/login",
    "/wave-audit",
    "/toolkit",
    "/toolkit-access",
    "/toolkit-download",
    "/audit/success?session_id=test",
    "/audit/intake?session_id=test",
    "/audit/report/test-order",
    "/members/products/wave-scout",
  ])("keeps known application route %s successful", async (path) => {
    const next = vi.fn(async () => new Response("app shell", { status: 200 }));
    const response = await handleRouteStatus(request(path), next);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("app shell");
  });

  it.each([
    "/wave-audit",
    "/toolkit",
    "/toolkit-access",
    "/toolkit-download",
    "/privacy",
    "/terms",
    "/audit/success?session_id=test",
    "/audit/intake?session_id=test",
    "/audit/report/test-order",
    "/members/products/wave-scout",
  ])("serves the SPA shell when a direct deep link %s reaches Pages as 404", async (path) => {
    const next = vi.fn(async () => new Response("not found", { status: 404 }));
    const spaFallback = vi.fn(async () => new Response("app shell", { status: 200 }));
    const response = await handleRouteStatus(request(path), next, spaFallback);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("app shell");
    expect(spaFallback).toHaveBeenCalledOnce();
  });

  it("serves the empty SPA shell instead of the prerendered homepage for a client route", async () => {
    const spaFallback = vi.fn(async () => htmlResponse('<div id="root"></div>'));
    const response = await handleRouteStatus(request("/login"), async () => homeShell(), spaFallback);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('<div id="root"></div>');
    expect(spaFallback).toHaveBeenCalledOnce();
  });

  it("publishes every static blog and episode page from the files on disk", () => {
    expect(publishedContent).toContain("/blog/");
    expect(publishedContent).toContain("/blog/christmas-edition/");
    expect(publishedContent).toContain("/blog/charleston-small-business-chatgpt-google-ai-overviews/");
    expect(publishedContent).toContain("/blog/what-does-an-aeo-audit-include-and-cost/");
    expect(publishedContent).toContain("/episodes/");
  });

  it.each(publishedContent)("keeps published static page %s successful", async (path) => {
    const response = await handleRouteStatus(request(path), async () => documentFor(path));
    expect(response.status).toBe(200);
    expect(await response.text()).toContain("article");
  });

  it("keeps an episode language link successful", async () => {
    const response = await handleRouteStatus(request("/episodes/?lang=fr"), async () => documentFor("/episodes/"));
    expect(response.status).toBe(200);
  });

  it("does not substitute the app shell for a missing static article", async () => {
    const fallback = vi.fn(async () => new Response("app shell"));
    const response = await handleRouteStatus(
      request("/blog/building-ai-surfer-one-wave-at-a-time-episode-1/"),
      async () => new Response("missing", { status: 404 }),
      fallback,
    );
    expect(response.status).toBe(404);
    expect(fallback).not.toHaveBeenCalled();
  });

  it.each([
    "/faq",
    "/does-not-exist",
    "/blog/no-such-episode/",
  ])("returns a real 404 without the homepage canonical for %s", async (path) => {
    const response = await handleRouteStatus(request(path), async () => homeShell());
    expect(response.status).toBe(404);
    const body = await response.text();
    expect(body).toContain("That wave drifted out to sea.");
    expect(body).not.toContain('rel="canonical"');
    expect(body).not.toContain("https://aisurfer.surf/");
    expect(body).not.toContain("<h1>Home</h1>");
  });

  it.each(["/sitemap_index.xml", "/llms-full.txt"])("returns the not-found page for missing asset %s", async (path) => {
    const response = await handleRouteStatus(
      request(path),
      async () => new Response("missing", { status: 404 }),
    );
    expect(response.status).toBe(404);
    const body = await response.text();
    expect(body).toContain("That wave drifted out to sea.");
    expect(body).not.toContain('rel="canonical"');
    expect(body).not.toContain("https://aisurfer.surf/");
  });

  it("keeps the published not-found page free of a homepage canonical", () => {
    const published = readFileSync("public/404.html", "utf8");
    expect(published.trim()).toBe(NOT_FOUND_HTML.trim());
    expect(published).not.toContain('rel="canonical"');
    expect(published).not.toContain("https://aisurfer.surf/");
  });

  it("serves /favicon.ico as an icon and still 404s other missing files", async () => {
    const ico = readFileSync("public/favicon.ico");
    expect([...ico.subarray(0, 4)]).toEqual([0, 0, 1, 0]);
    const count = ico.readUInt16LE(4);
    expect(count).toBeGreaterThanOrEqual(3);
    const sizes = Array.from({ length: count }, (_, index) => ico[6 + index * 16] || 256);
    expect(sizes).toEqual(expect.arrayContaining([16, 32, 48]));

    const response = await handleRouteStatus(
      request("/favicon.ico"),
      async () => new Response(ico, { status: 200, headers: { "Content-Type": "image/x-icon" } }),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toMatch(/^image\/(x-icon|vnd\.microsoft\.icon)/);
    const body = Buffer.from(await response.arrayBuffer());
    expect([...body.subarray(0, 4)]).toEqual([0, 0, 1, 0]);
    expect(body.includes(Buffer.from("That wave drifted out to sea."))).toBe(false);

    const missing = await handleRouteStatus(
      request("/not-a-real-file.txt"),
      async () => new Response("missing", { status: 404 }),
    );
    expect(missing.status).toBe(404);
    const missingBody = await missing.text();
    expect(missingBody).toContain("That wave drifted out to sea.");
    expect(missingBody).not.toContain('rel="canonical"');
  });

  it("preserves static assets and existing error responses", async () => {
    const assetResponse = await handleRouteStatus(request("/assets/app.js"), async () => new Response("js", { status: 200 }));
    const textResponse = await handleRouteStatus(request("/llms.txt"), async () => new Response("guide", { status: 200, headers: { "Content-Type": "text/plain" } }));
    const missingResponse = await handleRouteStatus(request("/missing.png"), async () => new Response("missing", { status: 404 }));
    expect(assetResponse.status).toBe(200);
    expect(await textResponse.text()).toBe("guide");
    expect(missingResponse.status).toBe(404);
    expect(await missingResponse.text()).not.toContain('rel="canonical"');
  });

  it.each(["/blog/", "/blog/christmas-edition/", "/episodes/"])(
    "matches GET status for an empty HEAD body on %s",
    async (path) => {
      const head = new Request(`https://aisurfer.surf${path}`, { method: "HEAD" });
      const next = vi.fn(async () => new Response(null, { status: 200, headers: { "Content-Type": "text/html" } }));
      const fetchHeadDocument = vi.fn(async () => documentFor(path));

      const response = await handleRouteStatus(head, next, undefined, fetchHeadDocument);

      expect(response.status).toBe(200);
      expect(await response.text()).toBe("");
      expect(fetchHeadDocument).toHaveBeenCalledOnce();
    },
  );

  it("returns 404 for HEAD when GET would be the wrong shell", async () => {
    const head = new Request("https://aisurfer.surf/blog/missing/", { method: "HEAD" });
    const response = await handleRouteStatus(
      head,
      async () => new Response(null, { status: 200 }),
      undefined,
      async () => homeShell(),
    );
    expect(response.status).toBe(404);
    expect(await response.text()).toBe("");
  });

  it.each([
    "/downloads/AI-Wave-Check-Toolkit.pdf",
    "/private-downloads/AI-Wave-Check-Toolkit.pdf",
    "/downloads/AI-Wave-Check-Toolkit-and-Visibility-Report.pdf",
    "/private-downloads/AI-Wave-Check-Toolkit-and-Visibility-Report.pdf",
  ])("does not serve the paid toolkit PDF at %s", async (path) => {
    const next = vi.fn(async () => new Response("pdf", {
      status: 200,
      headers: { "Content-Type": "application/pdf" },
    }));
    const response = await handleRouteStatus(request(path), next);
    expect(response.status).toBe(404);
    expect(await response.text()).toContain("That wave drifted out to sea.");
    expect(next).not.toHaveBeenCalled();
  });

  it.each([
    "/downloads/AI-Wave-Check-Toolkit-and-Visibility-Report.pdf",
    "/downloads/AI-Wave-Check-Toolkit.pdf",
    "/private-downloads/AI-Wave-Check-Toolkit-and-Visibility-Report.pdf",
  ])("does not replace a missing toolkit download %s with the app shell", async (path) => {
    const fallback = vi.fn(async () => new Response("app shell"));
    const response = await handleRouteStatus(
      request(path),
      async () => new Response("missing", { status: 404 }),
      fallback,
    );
    expect(response.status).toBe(404);
    expect(fallback).not.toHaveBeenCalled();
  });
});
