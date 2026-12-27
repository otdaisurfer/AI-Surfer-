import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { trackWaveCheckLead, trackWaveCheckStart } from "./waveCheckTracking";

describe("wave check tracking", () => {
  const gtag = vi.fn();

  beforeEach(() => {
    gtag.mockClear();
    window.gtag = gtag;
    sessionStorage.clear();
  });

  afterEach(() => {
    delete window.gtag;
    sessionStorage.clear();
  });

  it("fires wave_check_start once per session", () => {
    trackWaveCheckStart({ entry: "direct" });
    trackWaveCheckStart({ entry: "hero" });
    expect(gtag.mock.calls.filter(([, name]) => name === "wave_check_start")).toHaveLength(1);
  });

  it("fires generate_lead and wave_check_complete without sending the email", () => {
    trackWaveCheckLead({ score: 82, topCategory: "Lead", recommendedAgent: "Sales Rider" });
    expect(gtag).toHaveBeenCalledWith("event", "generate_lead", expect.objectContaining({ score: 82 }));
    expect(gtag).toHaveBeenCalledWith("event", "wave_check_complete", expect.objectContaining({ recommended_agent: "Sales Rider" }));
    expect(JSON.stringify(gtag.mock.calls)).not.toContain("@");
  });
});
