import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sendFunnelCtaClick, sendFunnelEventToGa, sendGaPageView, sendWaveCheckComplete } from "./ga4";

describe("ga4 helpers", () => {
  const gtag = vi.fn();
  beforeEach(() => {
    gtag.mockClear();
    window.gtag = gtag;
  });
  afterEach(() => {
    delete window.gtag;
    document.body.innerHTML = "";
    window.history.replaceState({}, "", "/");
  });

  it("does nothing when gtag is unavailable", () => {
    delete window.gtag;
    expect(() => sendFunnelEventToGa({ event: "pricing_view" })).not.toThrow();
  });

  it("sends funnel events through gtag with offer and value", () => {
    sendFunnelEventToGa({ event: "checkout_start", offer: "Wave Starter", price: 497 });
    expect(gtag).toHaveBeenCalledWith("event", "checkout_start", { offer_name: "Wave Starter", value: 497, currency: "USD" });
  });

  it("ignores invalid event names", () => {
    sendFunnelEventToGa({ event: "bad name!" });
    sendFunnelEventToGa({});
    expect(gtag).not.toHaveBeenCalled();
  });

  it("sends page_view with the current location", () => {
    sendGaPageView("/pricing");
    expect(gtag).toHaveBeenCalledWith("event", "page_view", expect.objectContaining({ page_path: "/pricing" }));
  });

  it("does not send a Checkout session id to GA4", () => {
    window.history.replaceState({}, "", "/toolkit-download?session_id=cs_synthetic_private&utm_source=stripe");
    sendGaPageView("/toolkit-download?session_id=cs_synthetic_private&utm_source=stripe");
    expect(gtag).toHaveBeenCalledWith("event", "page_view", expect.objectContaining({
      page_path: "/toolkit-download?utm_source=stripe",
      page_location: expect.not.stringContaining("cs_synthetic_private"),
    }));
    expect(JSON.stringify(gtag.mock.calls)).not.toContain("session_id");
  });

  it("tracks data-funnel-cta clicks and treats hero Wave Check CTAs as wave_check_start", () => {
    document.body.innerHTML = '<a href="/wave-check" data-funnel-cta="hero-wave-check"><span id="inner">Start</span></a>';
    sendFunnelCtaClick(document.getElementById("inner"));
    expect(gtag).toHaveBeenCalledWith("event", "funnel_cta_click", expect.objectContaining({ cta_id: "hero-wave-check", link_text: "Start" }));
    expect(gtag).toHaveBeenCalledWith("event", "wave_check_start", expect.objectContaining({ cta_id: "hero-wave-check" }));
  });

  it("ignores clicks outside a funnel CTA", () => {
    document.body.innerHTML = "<button id='x'>x</button>";
    sendFunnelCtaClick(document.getElementById("x"));
    expect(gtag).not.toHaveBeenCalled();
  });

  it("fires generate_lead and wave_check_complete without sending the email", () => {
    sendWaveCheckComplete({ score: 82, topCategory: "Lead", recommendedAgent: "Sales Rider" });
    expect(gtag).toHaveBeenCalledWith("event", "generate_lead", expect.objectContaining({ score: 82 }));
    expect(gtag).toHaveBeenCalledWith("event", "wave_check_complete", expect.objectContaining({ recommended_agent: "Sales Rider" }));
    expect(JSON.stringify(gtag.mock.calls)).not.toContain("@");
  });
});
