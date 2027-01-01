import { afterEach, expect, it, vi } from "vitest";
import { trackFunnelLink } from "./funnelAnalytics";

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
    "https://buy.stripe.com/14AeVd0hl7lg5aO9ZZ4gg0z",
    "https://buy.stripe.com/cNi4gz1lp9to46K2xx4gg0c",
    "https://example.org/",
  ]) {
    link.href = href;
    link.click();
  }
  expect(tag.mock.calls.map(call => call[1])).toEqual(["consultation_click", "begin_checkout", "begin_checkout", "begin_checkout"]);
  expect(tag.mock.calls[1][2]).toMatchObject({
    send_to: "G-PB5GTDQHXT",
    value: 97, currency: "USD", items: [{ item_name: "AEO Wave Audit", quantity: 1 }],
  });
  expect(tag.mock.calls[2][2]).toMatchObject({
    value: 67, currency: "USD", items: [{ item_name: "AI Wave Check Toolkit", quantity: 1 }],
  });
  expect(tag.mock.calls[3][2]).toMatchObject({
    send_to: "G-PB5GTDQHXT",
    value: 197, currency: "USD", items: [{ item_name: "Lead Leak Review", quantity: 1 }],
  });
});
