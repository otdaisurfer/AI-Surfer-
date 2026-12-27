import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { trackFunnelLink } from "../lib/funnelAnalytics";
import { sendFunnelCtaClick, sendFunnelEventToGa, sendGaPageView, type FunnelDetail } from "../lib/ga4";
import { initMetaPixel, trackMetaPageView } from "../lib/metaPixel";
import { trackWaveCheckStart } from "../lib/waveCheckTracking";

// Bridges the site's funnel events to GA4 and Meta Pixel, and reports SPA page views.
// index.html configures GA4 with send_page_view: false, so the initial load is sent here exactly once.
export default function GaTracker() {
  const { pathname, search } = useLocation();
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    initMetaPixel();
  }, []);

  useEffect(() => {
    const path = pathname + search;
    if (lastPath.current === path) return;
    lastPath.current = path;
    sendGaPageView(path);
    trackMetaPageView();
    if (pathname === "/wave-check" || pathname === "/wave-audit") {
      trackWaveCheckStart({ entry: "direct", page_path: pathname });
    }
  }, [pathname, search]);

  useEffect(() => {
    const onFunnel = (event: Event) => {
      const detail = (event as CustomEvent<FunnelDetail>).detail;
      if (detail?.event === "wave_check_start") {
        trackWaveCheckStart({
          offer_name: typeof detail.offer === "string" ? detail.offer : undefined,
        });
        return;
      }
      sendFunnelEventToGa(detail);
    };
    const onClick = (event: MouseEvent) => {
      sendFunnelCtaClick(event.target);
      if (!(event.target instanceof Element)) return;
      const cta = event.target.closest("[data-funnel-cta]");
      const ctaId = cta?.getAttribute("data-funnel-cta") ?? "";
      if (ctaId.includes("wave-check")) {
        trackWaveCheckStart({ cta_id: ctaId, offer_name: ctaId });
      }
    };
    window.addEventListener("ai-surfer:funnel", onFunnel);
    document.addEventListener("click", onClick, true);
    document.addEventListener("click", trackFunnelLink);
    return () => {
      window.removeEventListener("ai-surfer:funnel", onFunnel);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("click", trackFunnelLink);
    };
  }, []);

  return null;
}
