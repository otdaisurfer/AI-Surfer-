import { TOOLKIT_PAYMENT_LINK_URLS } from "../../src/pages/toolkit/toolkitPdfAccess";

export interface ToolkitPurchaseEnv {
  STRIPE_SECRET_KEY?: string;
}

interface StripePrice {
  unit_amount?: number | null;
  currency?: string | null;
  product?: string | { name?: string | null } | null;
}

interface StripeLineItem {
  description?: string | null;
  price?: StripePrice | null;
}

interface StripeCheckoutSession {
  id?: string;
  object?: string;
  amount_total?: number | null;
  currency?: string | null;
  payment_status?: string | null;
  status?: string | null;
  payment_link?: string | { id?: string; url?: string | null } | null;
  line_items?: { data?: StripeLineItem[] | null } | null;
  metadata?: Record<string, string> | null;
}

export type ToolkitPurchaseResult =
  | { ok: true; sessionId: string }
  | { ok: false; status: number; code: string; error: string };

const ALLOWED_LINKS = new Set<string>(TOOLKIT_PAYMENT_LINK_URLS);
const LOOKUP_WINDOW_MS = 60_000;
const LOOKUP_LIMIT = 20;
const RESULT_TTL_MS = 60_000;
const lookupHits = new Map<string, number[]>();
const resultCache = new Map<string, { expires: number; result: ToolkitPurchaseResult }>();

export function resetToolkitPurchaseGuards() {
  lookupHits.clear();
  resultCache.clear();
}

export function allowToolkitStripeLookup(clientKey: string, now = Date.now()): boolean {
  const recent = (lookupHits.get(clientKey) ?? []).filter((stamp) => now - stamp < LOOKUP_WINDOW_MS);
  if (recent.length >= LOOKUP_LIMIT) {
    lookupHits.set(clientKey, recent);
    return false;
  }
  recent.push(now);
  lookupHits.set(clientKey, recent);
  return true;
}

export function toolkitClientKey(request: Request): string {
  return request.headers.get("CF-Connecting-IP")
    || request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim()
    || "unknown";
}

export function validCheckoutSessionId(value: string | null): boolean {
  return Boolean(value && /^cs_(test_|live_)?[A-Za-z0-9_]+$/.test(value));
}

function normalizePaymentLinkUrl(value: string | null | undefined): string {
  if (!value) return "";
  try {
    const url = new URL(value);
    return `${url.origin}${url.pathname}`.replace(/\/$/, "");
  } catch {
    return "";
  }
}

async function stripeGet(path: string, secret: string, fetchStripe: typeof fetch): Promise<Response> {
  return fetchStripe(`https://api.stripe.com/v1/${path}`, {
    headers: { Authorization: `Bearer ${secret}` },
  });
}

export async function verifyToolkitPurchase(
  sessionId: string | null,
  env: ToolkitPurchaseEnv,
  fetchStripe: typeof fetch = fetch,
  clientKey = "unknown",
): Promise<ToolkitPurchaseResult> {
  if (!env.STRIPE_SECRET_KEY) {
    return {
      ok: false,
      status: 503,
      code: "not_configured",
      error: "Stripe purchase verification is not configured.",
    };
  }

  if (!validCheckoutSessionId(sessionId)) {
    return { ok: false, status: 400, code: "missing_session", error: "A valid checkout session is required." };
  }

  const cached = resultCache.get(sessionId!);
  if (cached && cached.expires > Date.now()) return cached.result;

  if (!allowToolkitStripeLookup(clientKey)) {
    return { ok: false, status: 429, code: "rate_limited", error: "Too many purchase checks. Try again shortly." };
  }

  let sessionResponse: Response;
  try {
    sessionResponse = await stripeGet(
      `checkout/sessions/${encodeURIComponent(sessionId!)}?expand[]=${encodeURIComponent("line_items.data.price.product")}`,
      env.STRIPE_SECRET_KEY,
      fetchStripe,
    );
  } catch {
    return { ok: false, status: 502, code: "stripe_unreachable", error: "Stripe could not be reached." };
  }

  let session: StripeCheckoutSession = {};
  try {
    session = await sessionResponse.json() as StripeCheckoutSession;
  } catch {
    session = {};
  }

  if (!sessionResponse.ok || session.object !== "checkout.session") {
    return { ok: false, status: 404, code: "unverified", error: "Checkout session could not be verified." };
  }

  const paid = session.payment_status === "paid" && session.status === "complete";
  const usd = session.currency?.toLowerCase() === "usd";
  if (!paid || !usd) {
    return { ok: false, status: 402, code: "unpaid", error: "This checkout is not a completed toolkit purchase." };
  }

  const paymentLink = session.payment_link;
  let paymentLinkUrl = typeof paymentLink === "object" && paymentLink ? paymentLink.url ?? "" : "";
  const paymentLinkId = typeof paymentLink === "string" ? paymentLink : paymentLink?.id;

  if (!paymentLinkUrl && paymentLinkId) {
    try {
      const linkResponse = await stripeGet(
        `payment_links/${encodeURIComponent(paymentLinkId)}`,
        env.STRIPE_SECRET_KEY,
        fetchStripe,
      );
      if (linkResponse.ok) {
        const link = await linkResponse.json() as { url?: string };
        paymentLinkUrl = link.url ?? "";
      }
    } catch {
      paymentLinkUrl = "";
    }
  }

  if (!ALLOWED_LINKS.has(normalizePaymentLinkUrl(paymentLinkUrl))) {
    const denied = { ok: false, status: 403, code: "wrong_product", error: "This checkout is not a toolkit purchase." } as const;
    resultCache.set(sessionId!, { expires: Date.now() + RESULT_TTL_MS, result: denied });
    return denied;
  }

  const accepted = { ok: true, sessionId: session.id ?? sessionId! } as const;
  resultCache.set(sessionId!, { expires: Date.now() + RESULT_TTL_MS, result: accepted });
  return accepted;
}
