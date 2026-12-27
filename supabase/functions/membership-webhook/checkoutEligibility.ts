// A completed Checkout session alone is not proof of a successful payment.
type CheckoutEvidence = {
  status?: string | null;
  payment_status?: string | null;
  mode?: string | null;
  amount_total?: number | null;
  currency?: string | null;
  customer?: unknown;
  metadata?: Record<string, string> | null;
};

export function classifyCheckout(session: CheckoutEvidence): "wave-starter" | "membership" | "ignore" {
  if (session.status !== "complete" || session.payment_status !== "paid") return "ignore";
  if (session.metadata?.offer_slug === "wave-starter" && session.mode === "payment" &&
      session.amount_total === 49_700 && session.currency?.toLowerCase() === "usd") {
    return "wave-starter";
  }
  // Keep recognized legacy membership names for existing paid subscribers.
  // New products/entitlements require separately verified price-ID mapping.
  const tier = session.metadata?.tier;
  const knownPaidTiers = ["bronze", "wave", "tsunami", "enterprise"];
  if (session.mode === "subscription" && session.customer &&
      session.metadata?.product_slug === "ai-surfer-membership" &&
      typeof tier === "string" && knownPaidTiers.includes(tier)) {
    return "membership";
  }
  return "ignore";
}
