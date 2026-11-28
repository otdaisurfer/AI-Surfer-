import { describe, expect, it } from "vitest";
import { getPublicOffer, PRICING_OFFERS, productDetailsPath } from "./publicOffers";
import { getServiceOffer, SERVICE_OFFERS } from "../members/serviceOffers";
import { PRODUCT_VISUALS } from "../../components/productVisuals";

describe("public offer details", () => {
  it("covers public pricing, catalog and visual cards without a member detour", () => {
    const visualAliases: Record<string, string> = {
      "aeo-geo-wave-audit": "aeo-wave-audit",
      "lead-leak-finder": "ai-lead-leak-finder",
    };
    const slugs = new Set([
      ...PRICING_OFFERS.map(offer => offer.slug),
      ...SERVICE_OFFERS.map(offer => offer.slug),
      ...PRODUCT_VISUALS.map(offer => visualAliases[offer.slug] ?? offer.slug),
      "business-starter-kit",
    ]);
    for (const slug of slugs) {
      const offer = getPublicOffer(slug);
      expect(offer?.title).toBeTruthy();
      expect(offer?.includes.length).toBeGreaterThan(0);
      expect(offer?.timing).toBeTruthy();
      expect(productDetailsPath(slug)).toBe("/products/" + slug);
      expect(offer?.href).not.toMatch(/^\/(login|members)(\/|$)/);
    }
  });

  it("preserves the $97 and $497 checkout destinations and the consult-first offers", () => {
    for (const [slug, expected] of [["aeo-wave-audit", 97], ["wave-starter", 497]] as const) {
      const offer = getPublicOffer(slug);
      expect(offer).toMatchObject({ priceValue: expected, kind: "checkout", href: getServiceOffer(slug)?.checkoutUrl });
      expect(offer?.href).toMatch(/^https:\/\/buy\.stripe\.com\//);
    }
    for (const [slug, expected] of [["wave-builder", 1997], ["tsunami-growth", 3997]] as const) {
      const offer = getPublicOffer(slug);
      expect(offer).toMatchObject({ priceValue: expected, kind: "strategy" });
      expect(offer?.href).toMatch(/^https:\/\/calendly\.com\//);
    }
  });

  it("keeps free and unavailable products out of checkout and rejects unknown slugs", () => {
    expect(getPublicOffer("free-ai-wave-check")).toMatchObject({ kind: "free", href: "/wave-check" });
    expect(getPublicOffer("prompt-architect")).toMatchObject({ kind: "contact", href: "/contact" });
    for (const slug of ["", "__proto__", "constructor", "not-a-real-offer"]) {
      expect(getPublicOffer(slug)).toBeNull();
    }
  });
});
