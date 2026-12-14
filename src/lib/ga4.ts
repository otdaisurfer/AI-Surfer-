// GA4 helpers. The site loads gtag.js directly (no GTM container), so events must be sent
// through gtag('event', ...). A plain dataLayer.push({ event: ... }) never reaches GA4 without GTM.

type GtagParams = Record<string, string | number | boolean | undefined>;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export type FunnelDetail = { event?: unknown; offer?: unknown; price?: unknown };

function cleanParams(params: GtagParams): GtagParams {
  return Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== ""));
}

export function sendGaEvent(name: string, params: GtagParams = {}) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag("event", name, cleanParams(params));
}

export function sendGaPageView(path: string) {
  sendGaEvent("page_view", {
    page_path: path,
    page_location: window.location.href,
    page_title: document.title,
  });
}

export function sendFunnelEventToGa(detail: FunnelDetail | null | undefined) {
  const name = typeof detail?.event === "string" ? detail.event : "";
  if (!/^[a-z][a-z0-9_]{0,39}$/i.test(name)) return;
  const price = typeof detail?.price === "number" ? detail.price : undefined;
  sendGaEvent(name, {
    offer_name: typeof detail?.offer === "string" ? detail.offer : undefined,
    value: price,
    currency: price === undefined ? undefined : "USD",
  });
}

export function sendFunnelCtaClick(target: EventTarget | null) {
  if (!(target instanceof Element)) return;
  const cta = target.closest("[data-funnel-cta]");
  if (!cta) return;
  const ctaId = cta.getAttribute("data-funnel-cta") ?? "";
  const link = cta instanceof HTMLAnchorElement ? cta : null;
  const params = {
    cta_id: ctaId,
    link_url: link?.href,
    link_text: cta.textContent?.trim().replace(/\s+/g, " ").slice(0, 100),
    transport_type: "beacon",
  };
  sendGaEvent("funnel_cta_click", params);
  if (ctaId.startsWith("hero-wave-check")) sendGaEvent("wave_check_start", { ...params, offer_name: ctaId });
}

export function sendWaveCheckComplete(result: { score: number; topCategory: string; recommendedAgent: string }) {
  const params = {
    lead_source: "wave-check",
    score: result.score,
    top_category: result.topCategory,
    recommended_agent: result.recommendedAgent,
  };
  sendGaEvent("generate_lead", params);
  sendGaEvent("wave_check_complete", params);
}
