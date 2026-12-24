// The current hosted offer is a one-time, undiscounted $497 USD checkout.
// A future promotion or tax change needs an explicit review of the totals.
export const receiptExpand = ["line_items", "payment_intent.latest_charge"];
export function receiptUrl(id: string) {
  const url = new URL("https://api.stripe.com/v1/checkout/sessions/" + encodeURIComponent(id));
  for (const field of receiptExpand) url.searchParams.append("expand[]", field);
  return url.href;
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
export function verifiedStarterEmail(input: unknown, requestedId: string): string | null {
  const s = record(input);
  if (!/^cs_live_[a-zA-Z0-9_]{1,250}$/.test(requestedId) || s.id !== requestedId ||
      s.object !== "checkout.session" || s.mode !== "payment" || s.livemode !== true ||
      s.payment_status !== "paid" || s.status !== "complete" || s.currency !== "usd" ||
      s.amount_subtotal !== 49700 || s.amount_total !== 49700 ||
      s.payment_link !== "plink_1UFGD3Ex9w41hLcklxOvUg4f" || record(s.metadata).offer_slug !== "wave-starter") return null;
  const lines = record(s.line_items);
  if (lines.has_more !== false || !Array.isArray(lines.data) || lines.data.length !== 1) return null;
  const line = record(lines.data[0]);
  const price = record(line.price);
  if (line.quantity !== 1 || price.id !== "price_1UFGCrEx9w41hLckoEbkez4J" ||
      price.product !== "prod_VFlkieeudAu6TG" || price.currency !== "usd" || price.unit_amount !== 49700) return null;
  const pi = record(s.payment_intent);
  const charge = record(pi.latest_charge);
  if (pi.object !== "payment_intent" || typeof pi.id !== "string" || !/^pi_\w+$/.test(pi.id) ||
      pi.livemode !== true || pi.status !== "succeeded" || pi.amount_received !== 49700 || pi.currency !== "usd" ||
      charge.object !== "charge" || typeof charge.id !== "string" || !/^ch_\w+$/.test(charge.id) ||
      charge.payment_intent !== pi.id || charge.livemode !== true || charge.paid !== true || charge.captured !== true ||
      charge.status !== "succeeded" || charge.amount !== 49700 || charge.amount_captured !== 49700 || charge.currency !== "usd" ||
      charge.disputed !== false || charge.refunded !== false || charge.amount_refunded !== 0) return null;
  const email = record(s.customer_details).email ?? s.customer_email;
  return typeof email === "string" && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ? email.toLowerCase().trim() : null;
}
