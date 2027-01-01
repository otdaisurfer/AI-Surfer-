import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sendFunnelCtaClick, sendFunnelEventToGa, sendGaPageView } from "./ga4";

describe("ga4 helpers", () => {
  const gtag = vi.fn();
  beforeEach(() => {
    gtag.mockClear();
    window.gtag = gtag;
  });
  afterEach(() => {
    delete window.gtag;
    document.body.innerHTML = "";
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

  it("tracks data-funnel-cta clicks", () => {
    document.body.innerHTML = '<a href="/wave-check" data-funnel-cta="hero-wave-check"><span id="inner">Start</span></a>';
    sendFunnelCtaClick(document.getElementById("inner"));
    expect(gtag).toHaveBeenCalledWith("event", "funnel_cta_click", expect.objectContaining({ cta_id: "hero-wave-check", link_text: "Start" }));
  });

  it("ignores clicks outside a funnel CTA", () => {
    document.body.innerHTML = "<button id='x'>x</button>";
    sendFunnelCtaClick(document.getElementById("x"));
    expect(gtag).not.toHaveBeenCalled();
  });

  it("does not send events on preview hosts", () => {
    const original = window.location;
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...original, hostname: "aisurferotd.pages.dev", href: "https://aisurferotd.pages.dev/pricing" },
    });
    try {
      sendGaPageView("/pricing");
      expect(gtag).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(window, "location", { configurable: true, value: original });
    }
  });

});
