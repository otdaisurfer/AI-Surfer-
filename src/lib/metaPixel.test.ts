import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  initMetaPixel,
  resetMetaPixelForTests,
  trackMetaInitiateCheckout,
  trackMetaLead,
  trackMetaPageView,
  trackMetaToolkitPurchase,
  trackMetaWaveCheckStart,
} from "./metaPixel";

describe("Meta Pixel helpers", () => {
  const fbq = vi.fn();

  beforeEach(() => {
    resetMetaPixelForTests();
    fbq.mockClear();
    window.fbq = fbq;
    localStorage.clear();
    sessionStorage.clear();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    delete window.fbq;
    resetMetaPixelForTests();
    vi.unstubAllEnvs();
  });

  it("no-ops when VITE_META_PIXEL_ID is unset", () => {
    vi.stubEnv("VITE_META_PIXEL_ID", "");
    expect(() => {
      initMetaPixel();
      trackMetaPageView();
      trackMetaLead();
      trackMetaWaveCheckStart();
      trackMetaInitiateCheckout({ name: "AI Wave Check Toolkit", price: 67 });
      trackMetaToolkitPurchase();
    }).not.toThrow();
    expect(fbq).not.toHaveBeenCalled();
  });

  it("fires standard events when a pixel ID is configured", () => {
    vi.stubEnv("VITE_META_PIXEL_ID", "1234567890");
    initMetaPixel();
    trackMetaPageView();
    trackMetaLead();
    trackMetaWaveCheckStart();
    trackMetaInitiateCheckout({ name: "AI Wave Check Toolkit", price: 67 });
    expect(fbq).toHaveBeenCalledWith("init", "1234567890");
    expect(fbq).toHaveBeenCalledWith("track", "PageView", {});
    expect(fbq).toHaveBeenCalledWith("track", "Lead", { content_name: "Free AI Wave Check" });
    expect(fbq).toHaveBeenCalledWith("trackCustom", "WaveCheckStart", { content_name: "Free AI Wave Check" });
    expect(fbq).toHaveBeenCalledWith("track", "InitiateCheckout", {
      content_name: "AI Wave Check Toolkit",
      value: 67,
      currency: "USD",
    });
  });

  it("fires Purchase once across refreshes", () => {
    vi.stubEnv("VITE_META_PIXEL_ID", "1234567890");
    initMetaPixel();
    trackMetaToolkitPurchase();
    trackMetaToolkitPurchase();
    expect(fbq.mock.calls.filter((call) => call[1] === "Purchase")).toHaveLength(1);
    expect(fbq).toHaveBeenCalledWith("track", "Purchase", {
      content_name: "AI Wave Check Toolkit",
      value: 67,
      currency: "USD",
    });
  });
});
