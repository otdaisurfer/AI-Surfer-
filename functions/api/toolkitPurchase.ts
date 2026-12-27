export interface ToolkitPurchaseEnv { STRIPE_SECRET_KEY?: string }

interface StripePrice {
  id?: string;
  unit_amount?: number | null;
  currency?: string | null;
  product?: string | { id?: string } | null;
}
interface StripeCharge {
  object?: string; id?: string; livemode?: boolean; paid?: boolean;
  captured?: boolean; status?: string; currency?: string; amount?: number;
  refunded?: boolean; amount_refunded?: number; disputed?: boolean;
}
interface StripeIntent {
  id?: string; object?: string; livemode?: boolean; status?: string;
  currency?: string; amount_received?: number; latest_charge?: StripeCharge | string | null;
}
interface StripeCheckoutSession {
  id?: string; object?: string; livemode?: boolean; mode?: string;
  amount_total?: number | null; amount_subtotal?: number | null; currency?: string;
  payment_status?: string; status?: string;
  payment_link?: string | { id?: string } | null;
  line_items?: { has_more?: boolean; data?: Array<{ quantity?: number; price?: StripePrice | null }> } | null;
  payment_intent?: StripeIntent | string | null;
  customer_details?: { email?: string | null } | null;
}

export type ToolkitPurchaseEvidence =
  | { ok: true; edition: "essential" | "complete"; buyerEmail: string | null; paymentIntentId: string }
  | { ok: false; status: number; code: string; error: string };

// Verified against the owner's existing Ocean Tide Drop live payment links, 2026-12-21.
// These are resource IDs, not credentials. Both offers promise the complete 28-page PDF.
const ALLOWED_OFFERS = {
  plink_1Ulj4FEx9w41hLck5MDz2TaD: { edition: "essential", price: "price_1Ulj4CEx9w41hLckYnUenoeS", subtotal: 6700 },
  plink_1Ulj4EEx9w41hLckI0ibk5oJ: { edition: "complete", price: "price_1Ulj4BEx9w41hLckgqvUhvDX", subtotal: 9700 },
} as const;
const PRODUCT_ID = "prod_VnJhEUUkRv1B9w";
const LOOKUP_WINDOW_MS = 60_000;
const LOOKUP_LIMIT = 20;
const MAX_TRACKED_CLIENTS = 4096;
const lookupHits = new Map<string, number[]>();

export function resetToolkitPurchaseGuards() { lookupHits.clear(); }

export function allowToolkitStripeLookup(clientKey: string, now = Date.now()): boolean {
  const recent = (lookupHits.get(clientKey) ?? []).filter((stamp) => now - stamp < LOOKUP_WINDOW_MS);
  if (recent.length >= LOOKUP_LIMIT) return false;
  if (!lookupHits.has(clientKey) && lookupHits.size >= MAX_TRACKED_CLIENTS) {
    for (const [key, hits] of lookupHits) {
      if (hits.every((stamp) => now - stamp >= LOOKUP_WINDOW_MS)) lookupHits.delete(key);
    }
    if (lookupHits.size >= MAX_TRACKED_CLIENTS) return false;
  }
  lookupHits.set(clientKey, [...recent, now]);
  return true;
}

export function toolkitClientKey(request: Request): string {
  return request.headers.get("CF-Connecting-IP")?.slice(0, 64) || "unknown";
}

export function validCheckoutSessionId(value: string | null): value is string {
  return Boolean(value && /^cs_live_[A-Za-z0-9_]{1,250}$/.test(value));
}

const fail = (status: number, code: string, error: string): ToolkitPurchaseEvidence => ({ ok: false, status, code, error });

// Server-only: never serialize this result directly into a client response.
export async function verifyToolkitPurchaseEvidence(
  sessionId: string | null,
  env: ToolkitPurchaseEnv,
  fetchStripe: typeof fetch = fetch,
  clientKey = "unknown",
): Promise<ToolkitPurchaseEvidence> {
  if (!env.STRIPE_SECRET_KEY) return fail(503, "not_configured", "Purchase verification is not available.");
  if (!validCheckoutSessionId(sessionId)) return fail(400, "missing_session", "A valid live checkout session is required.");
  if (!allowToolkitStripeLookup(clientKey)) return fail(429, "rate_limited", "Too many purchase checks. Try again shortly.");

  let session: StripeCheckoutSession;
  try {
    const params = new URLSearchParams();
    params.append("expand[]", "line_items");
    params.append("expand[]", "payment_intent.latest_charge");
    const response = await fetchStripe(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}?${params}`,
      { headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, "Cache-Control": "no-store" }, redirect: "error" },
    );
    if (response.status === 404) return fail(404, "unverified", "Checkout could not be verified.");
    if (!response.ok) return fail(502, "stripe_unavailable", "Purchase verification is temporarily unavailable.");
    session = await response.json() as StripeCheckoutSession;
  } catch {
    return fail(502, "stripe_unavailable", "Purchase verification is temporarily unavailable.");
  }

  if (!session || session.object !== "checkout.session" || session.id !== sessionId ||
      session.livemode !== true || session.mode !== "payment")
    return fail(403, "unverified", "Checkout could not be verified.");
  if (session.payment_status !== "paid" || session.status !== "complete" || session.currency !== "usd")
    return fail(402, "unpaid", "This checkout is not a completed toolkit purchase.");

  const linkId = typeof session.payment_link === "string" ? session.payment_link : session.payment_link?.id;
  const offer = linkId && Object.prototype.hasOwnProperty.call(ALLOWED_OFFERS, linkId)
    ? ALLOWED_OFFERS[linkId as keyof typeof ALLOWED_OFFERS] : undefined;
  const items = session.line_items?.data;
  const price = items?.[0]?.price;
  const productId = typeof price?.product === "string" ? price.product : price?.product?.id;

  if (!offer || session.line_items?.has_more !== false || !Array.isArray(items) || items.length !== 1 ||
      items[0].quantity !== 1 || price?.id !== offer.price || price.unit_amount !== offer.subtotal ||
      price.currency !== "usd" || productId !== PRODUCT_ID || session.amount_subtotal !== offer.subtotal ||
      typeof session.amount_total !== "number" || !Number.isSafeInteger(session.amount_total) || session.amount_total <= 0) {
    return fail(403, "wrong_product", "This checkout is not a verified toolkit purchase.");
  }

  // Re-check on every download. Checkout payment_status alone does not establish refund/dispute status.
  const intent = session.payment_intent;
  const charge = intent && typeof intent === "object" ? intent.latest_charge : null;
  const total = session.amount_total;
  if (!intent || typeof intent !== "object" || intent.object !== "payment_intent" ||
      !intent.id || intent.livemode !== true || intent.status !== "succeeded" ||
      intent.currency !== "usd" || intent.amount_received !== total ||
      !charge || typeof charge !== "object" || charge.object !== "charge" || !charge.id ||
      charge.livemode !== true || charge.paid !== true || charge.captured !== true ||
      charge.status !== "succeeded" || charge.currency !== "usd" || charge.amount !== total ||
      charge.refunded !== false || charge.amount_refunded !== 0 || charge.disputed !== false) {
    return fail(403, "payment_review", "This payment needs a support review before download.");
  }
  return { ok: true, edition: offer.edition, buyerEmail: typeof session.customer_details?.email === "string" ? session.customer_details.email : null, paymentIntentId: intent.id };
}

// Backwards-compatible response shape: do not expose buyer identity or payment IDs.
export type ToolkitPurchaseResult = {ok:true; edition:"essential"|"complete"} | Extract<ToolkitPurchaseEvidence,{ok:false}>;
export async function verifyToolkitPurchase(sessionId: string | null, env: ToolkitPurchaseEnv, fetchStripe: typeof fetch = fetch, clientKey = "unknown"): Promise<ToolkitPurchaseResult> {
  const evidence = await verifyToolkitPurchaseEvidence(sessionId, env, fetchStripe, clientKey);
  return evidence.ok ? {ok: true, edition: evidence.edition} : evidence;
}
