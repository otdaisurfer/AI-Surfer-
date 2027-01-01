import { AUDIT_STRIPE, STARTER_STRIPE } from "./checkoutLinks";
import { SERVICE_OFFERS } from "../pages/members/serviceOffers";
import { TOOLKIT_STRIPE_URL, TOOLKIT_NAME, TOOLKIT_PRICE } from "../pages/toolkit/constants";

import { sendGaEvent } from "./ga4";
import { GA4_MEASUREMENT_ID } from "./ga4Config";
import { trackMetaInitiateCheckout } from "./metaPixel";

const items = [
  {
    name: TOOLKIT_NAME,
    price: TOOLKIT_PRICE,
    priceId: "ai-wave-check-toolkit",
    checkoutUrl: TOOLKIT_STRIPE_URL,
  },
  ...SERVICE_OFFERS.flatMap(offer => [
    offer.slug === "aeo-wave-audit" ? { ...offer, checkoutUrl: AUDIT_STRIPE } :
      offer.slug === "wave-starter" ? { ...offer, checkoutUrl: STARTER_STRIPE } : offer,
    { ...offer.support, name: offer.name + " monthly support" },
  ]),
];

export function trackCheckout(url: string, afterSend?: () => void) {
  const item = items.find(candidate => candidate.checkoutUrl === url);
  if (!item) return;
  sendGaEvent("begin_checkout", {
    send_to: GA4_MEASUREMENT_ID,
    currency: "USD",
    value: item.price,
    items: [{ item_id: item.priceId, item_name: item.name, price: item.price, quantity: 1 }],
    ...(afterSend ? { event_callback: afterSend, event_timeout: 400 } : {}),
  });
  trackMetaInitiateCheckout({ name: item.name, price: item.price });
}

export function trackFunnelLink(event: MouseEvent) {
  if (event.defaultPrevented || !(event.target instanceof Element)) return;
  const link = event.target.closest<HTMLAnchorElement>("a[href]");
  if (!link) return;
  const destination = link.origin + link.pathname.replace(/\/$/, "");
  if (destination === "https://calendly.com/oceantidedrop/ai-surfer-business-ai-consultation") {
    sendGaEvent("consultation_click", { send_to: GA4_MEASUREMENT_ID, booking_provider: "calendly" });
  } else if (link.hostname === "buy.stripe.com" && !link.hasAttribute("data-audit-fallback")) {
    trackCheckout(destination);
  }
}
