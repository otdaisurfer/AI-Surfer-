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
});
