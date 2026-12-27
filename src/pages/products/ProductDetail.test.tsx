import { existsSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { isAppRoute } from "../../../functions/app-routes";
import ProductDetail, { heldWalkthroughReason } from "./ProductDetail";
import { getServiceOffer } from "../members/serviceOffers";
import walkthroughs from "./walkthroughs.json";

describe("public product walkthroughs", () => {
  it.each(walkthroughs)("serves $name with its own verified media or a visible hold", product => {
    const path = "/products/" + product.slug;
    expect(isAppRoute(path)).toBe(true);
    const html = renderToStaticMarkup(<MemoryRouter initialEntries={[path]}><Routes>
      <Route path="/products/:slug" element={<ProductDetail />} />
    </Routes></MemoryRouter>);
    const page = new DOMParser().parseFromString(html, "text/html");
    expect(page.querySelector("h1")?.textContent).toBe(product.name);
    if (heldWalkthroughReason(product.slug)) {
      expect(page.querySelector("video")).toBeNull();
      expect(page.querySelector('[aria-label="Walkthrough update"]')?.textContent).toContain(heldWalkthroughReason(product.slug));
      return;
    }
    for (const [selector, attr] of [["video source", "src"], ["video track", "src"], ["video", "poster"]]) {
      const asset = page.querySelector(selector)?.getAttribute(attr);
      expect(asset).toContain("/videos/products/" + product.slug + "/");
      expect(existsSync("public" + asset)).toBe(true);
    }
  });
  it("retains approved audit and review display names, existing slugs and prices", () => {
    expect(getServiceOffer("aeo-wave-audit")).toMatchObject({ name: "AI Surfer Wave Audit", price: 97 });
    expect(getServiceOffer("ai-lead-leak-finder")).toMatchObject({ name: "Lead Leak Review", price: 197 });
    expect(walkthroughs.find(item => item.slug === "aeo-wave-audit")?.name).toBe("AI Surfer Wave Audit");
    expect(walkthroughs.find(item => item.slug === "ai-lead-leak-finder")?.name).toBe("Lead Leak Review");
    expect(walkthroughs.find(item => item.slug === "free-ai-wave-check")?.name).toBe("Free AI Wave Check");
  });
  it("holds exactly the three unverified videos", () => {
    expect(walkthroughs.filter(item => heldWalkthroughReason(item.slug)).map(item => item.slug)).toEqual([
      "aeo-wave-audit", "wave-check-toolkit", "wave-check-toolkit-complete"
    ]);
  });
  it("rejects unknown product slugs", () => {
    expect(isAppRoute("/products/no-such-product")).toBe(false);
  });
});
