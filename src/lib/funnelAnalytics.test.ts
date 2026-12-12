import { afterEach, expect, it, vi } from "vitest";
import { trackFunnelLink, trackSavedWaveCheck } from "./funnelAnalytics";

afterEach(() => vi.unstubAllGlobals());

it("counts known funnel links and a saved Wave Check in the verified property", () => {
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
  trackSavedWaveCheck();
  expect(tag.mock.calls.map(call => call[1])).toEqual(["consultation_click", "begin_checkout", "generate_lead"]);
  expect(tag.mock.calls[1][2]).toMatchObject({
    value: 97, currency: "USD", items: [{ item_name: "AEO Wave Audit", quantity: 1 }],
  });
  expect(tag.mock.calls[2][2]).toEqual({ send_to: "G-PB5GTDQHXT", lead_source: "free_ai_wave_check" });
});
