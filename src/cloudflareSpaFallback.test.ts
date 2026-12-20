import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("Cloudflare Pages routing", () => {
  it("sends page requests through the route function and publishes a real 404", () => {
    const redirects = readFileSync("public/_redirects", "utf8");
    expect(redirects).not.toMatch(/^\/\*\s+\/index\.html\s+200/m);
    expect(redirects).not.toMatch(/\/downloads/);
    expect(redirects).toMatch(/^\/wave-audit\s+\/wave-check\s+302/m);

    const notFound = readFileSync("public/404.html", "utf8");
    expect(existsSync("public/404.html")).toBe(true);
    expect(notFound).toContain("That wave drifted out to sea.");
    expect(notFound).not.toMatch(/rel="canonical"/);
    expect(notFound).not.toContain("https://aisurfer.surf/");

    const routes = JSON.parse(readFileSync("public/_routes.json", "utf8"));
    expect(routes.include).toEqual(["/*"]);
    expect(routes.exclude).toEqual(expect.arrayContaining(["/*.ico"]));
    expect(routes.exclude).not.toEqual(expect.arrayContaining(["/api/*", "/blog/*", "/downloads/*"]));
    expect(routes.exclude).not.toContain("/*.mp4");
    expect(routes.exclude).not.toContain("/videos/*");
    expect(existsSync("public/favicon.ico")).toBe(true);
  });
});
