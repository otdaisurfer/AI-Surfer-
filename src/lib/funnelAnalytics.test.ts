import { afterEach, expect, it, vi } from "vitest";
import { trackCheckout, trackFunnelLink } from "./funnelAnalytics";
import { getServiceOffer } from "../pages/members/serviceOffers";

afterEach(() => vi.unstubAllGlobals());

it("counts known funnel links in the verified property", () => {
  const tag = vi.fn();
  vi.stubGlobal("gtag", tag);
  const link = document.createElement("a");
  link.addEventListener("click", trackFunnelLink);
  link.addEventListener("click", event => event.preventDefault());
  for (const href of [
    "https://calendly.com/oceantidedrop/ai-surfer-business-ai-consultation",
    "https://buy.stripe.com/eVq4gzaVZ350cDg5JJ4gg0a",
    "https://example.org/",
  ]) {
    link.href = href;
    link.click();
  }
  expect(tag.mock.calls.map(call => call[1])).toEqual(["consultation_click", "begin_checkout"]);
  expect(tag.mock.calls[1][2]).toMatchObject({
    value: 97, currency: "USD", items: [{ item_name: "AEO Wave Audit", quantity: 1 }],
  });
});


it("preserves the audit's historical analytics label and identifiers after the public rename", () => {
  const tag = vi.fn();
  vi.stubGlobal("gtag", tag);
  const offer = getServiceOffer("aeo-wave-audit")!;
  expect(offer.name).toBe("AI Surfer Wave Audit");
  trackCheckout(offer.checkoutUrl);
  trackCheckout(offer.support.checkoutUrl);
  expect(tag.mock.calls.map(call => call[1])).toEqual(["begin_checkout", "begin_checkout"]);
  expect(tag.mock.calls[0][2]).toMatchObject({
    value: 97, currency: "USD",
    items: [{ item_id: offer.priceId, item_name: "AEO Wave Audit", price: 97, quantity: 1 }],
  });
  expect(tag.mock.calls[1][2]).toMatchObject({
    value: offer.support.price, currency: "USD",
    items: [{ item_id: offer.support.priceId, item_name: "AEO Wave Audit monthly support", quantity: 1 }],
  });
});
