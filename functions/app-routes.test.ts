import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { APP_ROUTE_PATTERNS, isAppRoute } from "./app-routes";

function routesInRouter(): string[] {
  const source = readFileSync("src/RouterApp.tsx", "utf8");
  const routes: string[] = [];
  const parents: string[] = [];

  for (const raw of source.split("\n")) {
    const line = raw.trim();
    if (line.startsWith("</Route")) {
      parents.pop();
      continue;
    }
    if (!line.startsWith("<Route")) continue;
    const path = /path="([^"]+)"/.exec(line)?.[1];
    if (path === "*") continue;
    if (path) {
      const full = path.startsWith("/") ? path : `${parents.at(-1) ?? ""}/${path}`;
      routes.push(full);
      if (line.endsWith(">") && !line.endsWith("/>")) parents.push(full);
    }
  }

  return routes;
}

describe("application routes", () => {
  it("matches every route declared in RouterApp", () => {
    expect(new Set(routesInRouter())).toEqual(new Set(APP_ROUTE_PATTERNS));
  });

  it("recognizes parameterized routes and rejects unknown paths", () => {
    expect(isAppRoute("/members/products/wave-scout")).toBe(true);
    expect(isAppRoute("/audit/report/order-1")).toBe(true);
    expect(isAppRoute("/members/")).toBe(true);
    expect(isAppRoute("/faq")).toBe(false);
    expect(isAppRoute("/blog/what-does-an-aeo-audit-include-and-cost/")).toBe(false);
    expect(isAppRoute("/blog/how-to-check-if-chatgpt-mentions-your-business/")).toBe(false);
    expect(isAppRoute("/blog/how-to-get-ai-help-for-your-small-business/")).toBe(false);
    expect(isAppRoute("/charleston-ai-automation/")).toBe(false);
    expect(isAppRoute("/members/not-a-page")).toBe(false);
  });
});
