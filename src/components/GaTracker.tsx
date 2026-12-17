import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { trackFunnelLink } from "../lib/funnelAnalytics";
import { sendFunnelCtaClick, sendFunnelEventToGa, sendGaPageView, type FunnelDetail } from "../lib/ga4";

// Bridges the site's funnel events to GA4 and reports SPA page views.
// index.html configures GA4 with send_page_view: false, so the initial load is sent here exactly once.
export default function GaTracker() {
  const { pathname, search } = useLocation();
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    const path = pathname + search;
    if (lastPath.current === path) return;
    lastPath.current = path;
    sendGaPageView(path);
  }, [pathname, search]);

  useEffect(() => {
    const onFunnel = (event: Event) => sendFunnelEventToGa((event as CustomEvent<FunnelDetail>).detail);
    const onClick = (event: MouseEvent) => sendFunnelCtaClick(event.target);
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
