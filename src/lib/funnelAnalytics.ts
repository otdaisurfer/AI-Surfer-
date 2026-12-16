import { MEMBERSHIP, SERVICE_OFFERS } from "../pages/members/serviceOffers";

import { sendGaEvent } from "./ga4";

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
  sendGaEvent("begin_checkout", {
    send_to: "G-PB5GTDQHXT",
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
    sendGaEvent("consultation_click", { send_to: "G-PB5GTDQHXT", booking_provider: "calendly" });
  } else if (link.hostname === "buy.stripe.com" && !link.hasAttribute("data-audit-fallback")) {
    trackCheckout(destination);
  }
}
