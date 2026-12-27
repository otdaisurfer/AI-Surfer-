import { sendGaEvent } from "./ga4";
import { trackMetaLead, trackMetaWaveCheckStart } from "./metaPixel";

const WAVE_CHECK_START_KEY = "ai-surfer:wave-check-start";
const WAVE_CHECK_LEAD_KEY = "ai-surfer:wave-check-lead";

function alreadyTracked(key: string): boolean {
  if (typeof window === "undefined") return true;
  try {
    if (window.sessionStorage.getItem(key)) return true;
    window.sessionStorage.setItem(key, "1");
    return false;
  } catch {
    return false;
  }
}

export function trackWaveCheckStart(params: Record<string, unknown> = {}) {
  if (alreadyTracked(WAVE_CHECK_START_KEY)) return;
  sendGaEvent("wave_check_start", params);
  trackMetaWaveCheckStart();
}

export function trackWaveCheckLead(result: { score: number; topCategory: string; recommendedAgent: string }) {
  const params = {
    lead_source: "wave-check",
    score: result.score,
    top_category: result.topCategory,
    recommended_agent: result.recommendedAgent,
  };
  if (!alreadyTracked(WAVE_CHECK_LEAD_KEY)) {
    sendGaEvent("generate_lead", params);
    trackMetaLead();
  }
  sendGaEvent("wave_check_complete", params);
}
