import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { onRequest } from "./[[path]]";

describe("Christmas Journey route reconciliation", () => {
  it.each(["GET", "HEAD"])("serves the Christmas article for %s", async (method) => {
    const path = "/blog/christmas-edition/";
    const html = readFileSync("public/blog/christmas-edition/index.html", "utf8");
    const asset = () => new Response(html, { headers: { "Content-Type": "text/html" } });
    const response = await onRequest({
      request: new Request(`https://aisurfer.surf${path}`, { method }),
      next: async () => method === "GET" ? asset() : new Response(null),
      env: { ASSETS: { fetch: async () => asset() } },
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("text/html");
    const body = await response.text();
    if (method === "HEAD") expect(body).toBe("");
    else expect(body).toContain(`rel="canonical" href="https://aisurfer.surf${path}"`);
  });

  it.each([
    ["GET", "/home", "/"],
    ["HEAD", "/home/", "/"],
    ["GET", "/reviews", "/pricing"],
    ["HEAD", "/reviews/", "/pricing"],
  ])("preserves attribution on the %s %s redirect", async (method, path, destination) => {
    const unused = async () => { throw new Error("Legacy redirect must run before the asset lookup"); };
    const query = "?utm_source=playlist&ref=seasonal";
    const response = await onRequest({
      request: new Request(`https://aisurfer.surf${path}${query}`, { method }),
      next: unused,
      env: { ASSETS: { fetch: unused } },
    });
    expect(response.status).toBe(301);
    expect(response.headers.get("Location")).toBe(`https://aisurfer.surf${destination}${query}`);
  });

  it.each(["GET", "HEAD"])("redirects %s /lead-leak-finder to the homepage section", async (method) => {
    const unused = async () => { throw new Error("Lead Leak Finder redirect must run before the asset lookup"); };
    const query = "?utm_source=whatsapp&ref=catalog";
    const response = await onRequest({
      request: new Request(`https://aisurfer.surf/lead-leak-finder/${query}`, { method }),
      next: unused,
      env: { ASSETS: { fetch: unused } },
    });
    expect(response.status).toBe(301);
    expect(response.headers.get("Location")).toBe(`https://aisurfer.surf/${query}#lead-leak-finder`);
  });
});
