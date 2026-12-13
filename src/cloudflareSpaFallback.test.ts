import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("Cloudflare Pages SPA routing", () => {
  it("leaves static HTML matching and native SPA fallback to Pages", () => {
    const redirects = readFileSync("public/_redirects", "utf8");
    expect(redirects).not.toMatch(/^\/\*\s+\/index\.html\s+200/m);
    expect(redirects).not.toMatch(/\/downloads/);
    expect(redirects).toMatch(/^\/wave-audit\s+\/wave-check\s+302/m);
    expect(existsSync("public/404.html")).toBe(false);
    expect(JSON.parse(readFileSync("public/_routes.json", "utf8")).include).toEqual(["/api/*"]);
  });
});
