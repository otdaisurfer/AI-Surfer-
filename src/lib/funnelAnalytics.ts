import { MEMBERSHIP, SERVICE_OFFERS } from "../pages/members/serviceOffers";

type AnalyticsWindow = Window & {
  gtag?: (command: "event", name: string, parameters: Record<string, unknown>) => void;
};

function send(name: string, parameters: Record<string, unknown>) {
  (window as AnalyticsWindow).gtag?.("event", name, {
    ...parameters,
    send_to: "G-PB5GTDQHXT",
  });
}

export function trackSavedWaveCheck() {
  send("generate_lead", { lead_source: "free_ai_wave_check" });
}

const items = [
  MEMBERSHIP,
  ...SERVICE_OFFERS.flatMap(offer => [
    offer,
    { ...offer.support, name: offer.name + " monthly support" },
  ]),
];

export function trackCheckout(url: string, afterSend?: () => void) {
  const item = items.find(candidate => candidate.checkoutUrl === url);
  if (!item) return;
  send("begin_checkout", {
    currency: "USD",
    value: item.price,
    items: [{ item_id: item.priceId, item_name: item.name, price: item.price, quantity: 1 }],
    ...(afterSend ? { event_callback: afterSend, event_timeout: 400 } : {}),
  });
}

export function trackFunnelLink(event: MouseEvent) {
  if (event.defaultPrevented || !(event.target instanceof Element)) return;
  const link = event.target.closest<HTMLAnchorElement>("a[href]");
  if (!link) return;
  const destination = link.origin + link.pathname.replace(/\/$/, "");
  if (destination === "https://calendly.com/oceantidedrop/ai-surfer-business-ai-consultation") {
    send("consultation_click", { booking_provider: "calendly" });
  } else if (link.hostname === "buy.stripe.com" && !link.hasAttribute("data-audit-fallback")) {
    trackCheckout(destination);
  }
}
