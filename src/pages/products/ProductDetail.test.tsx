import { existsSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { isAppRoute } from "../../../functions/app-routes";
import ProductDetail from "./ProductDetail";
import walkthroughs from "./walkthroughs.json";

describe("public product walkthroughs", () => {
  it.each(walkthroughs)("serves $name with its own playable asset and captions", product => {
    const path = "/products/" + product.slug;
    expect(isAppRoute(path)).toBe(true);
    const html = renderToStaticMarkup(<MemoryRouter initialEntries={[path]}><Routes>
      <Route path="/products/:slug" element={<ProductDetail />} />
    </Routes></MemoryRouter>);
    const page = new DOMParser().parseFromString(html, "text/html");
    expect(page.querySelector("h1")?.textContent).toBe(product.name);
    for (const [selector, attr] of [["video source", "src"], ["video track", "src"], ["video", "poster"]]) {
      const asset = page.querySelector(selector)?.getAttribute(attr);
      expect(asset).toContain("/videos/products/" + product.slug + "/");
      expect(existsSync("public" + asset)).toBe(true);
    }
  });
  it("rejects unknown product slugs", () => {
    expect(isAppRoute("/products/no-such-product")).toBe(false);
  });
  it("serves the $197 Lead Leak Review at /lead-leak-finder with the existing Stripe checkout", () => {
    expect(isAppRoute("/lead-leak-finder")).toBe(true);
    const html = renderToStaticMarkup(<MemoryRouter initialEntries={["/lead-leak-finder"]}><Routes>
      <Route path="/lead-leak-finder" element={<ProductDetail slug="ai-lead-leak-finder" />} />
    </Routes></MemoryRouter>);
    const page = new DOMParser().parseFromString(html, "text/html");
    expect(page.querySelector("h1")?.textContent).toBe("Lead Leak Review");
    expect(html).toContain("$197");
    const buy = page.querySelector('a[data-funnel-cta="lead-leak-paid-review"]');
    expect(buy?.textContent).toContain("Buy Lead Leak Review");
    expect(buy?.getAttribute("href")).toBe("https://buy.stripe.com/cNi4gz1lp9to46K2xx4gg0c");
  });
});
