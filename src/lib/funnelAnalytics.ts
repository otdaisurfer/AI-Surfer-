import { SERVICE_OFFERS } from "../pages/members/serviceOffers";

import { sendGaEvent } from "./ga4";

const items = [
  ...SERVICE_OFFERS.flatMap(offer => {
    // Preserve the historical GA4 item label independently of customer-facing copy.
    const analyticsName = offer.slug === "aeo-wave-audit" ? "AEO Wave Audit" : offer.name;
    return [
      { ...offer, name: analyticsName },
      { ...offer.support, name: analyticsName + " monthly support" },
    ];
  }),
];

export function trackCheckout(url: string, afterSendOrEntry?: (() => void) | string, explicitEntry?: string) {
  const afterSend = typeof afterSendOrEntry === "function" ? afterSendOrEntry : undefined;
  const entry = typeof afterSendOrEntry === "string" ? afterSendOrEntry : explicitEntry;
  const item = items.find(candidate => candidate.checkoutUrl === url);
  if (!item) return;
  sendGaEvent("begin_checkout", {
    send_to: "G-GVHNNP6Q6C",
    currency: "USD",
    value: item.price,
    items: [{ item_id: item.priceId, item_name: item.name, price: item.price, quantity: 1 }],
    ...(afterSend ? { event_callback: afterSend, event_timeout: 400 } : {}),
    ...(entry && ["score", "report", "guest"].includes(entry) ? { audit_entry: entry } : {}),
  });
}

export function trackFunnelLink(event: MouseEvent) {
  if (event.defaultPrevented || !(event.target instanceof Element)) return;
  const link = event.target.closest<HTMLAnchorElement>("a[href]");
  if (!link) return;
  const destination = link.origin + link.pathname.replace(/\/$/, "");
  if (destination === "https://calendly.com/oceantidedrop/ai-surfer-business-ai-consultation") {
    sendGaEvent("consultation_click", { send_to: "G-GVHNNP6Q6C", booking_provider: "calendly" });
  } else if (link.hostname === "buy.stripe.com" && !link.hasAttribute("data-audit-fallback")) {
    // Tagged audit links only record deliberate browser activations.
    if (link.dataset.auditEntry && !event.isTrusted) return;
    trackCheckout(destination, undefined, link.dataset.auditEntry);
  }
}
