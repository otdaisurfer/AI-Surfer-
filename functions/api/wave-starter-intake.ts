import { receiptUrl, verifiedStarterEmail } from "../../supabase/functions/membership-webhook/starterReceipt.ts";
import { identity } from "./toolkitBuyerRecovery";
import { authFrom } from "./toolkitRouteAuth";
interface WaveStarterIntakeEnv {
  SUPABASE_ANON_KEY?: string;
  STRIPE_SECRET_KEY?: string;
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

interface StripeCheckoutSession {
  id?: string;
  object?: string;
  amount_total?: number | null;
  currency?: string | null;
  payment_status?: string | null;
  status?: string | null;
  customer_details?: {
    email?: string | null;
    name?: string | null;
  } | null;
  customer_email?: string | null;
  metadata?: Record<string, string> | null;
}

type IntakePayload = {
  sessionId?: string;
  contactName?: string;
  email?: string;
  businessName?: string;
  website?: string;
  primaryGoal?: string;
  biggestBottleneck?: string;
  systemsUsed?: string[];
  notes?: string;
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    },
  });
}

function validSessionId(value: string | undefined) {
  return Boolean(value && /^cs_live_[A-Za-z0-9_]{1,250}$/.test(value));
}

function cleanText(value: string | undefined, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function cleanUrl(value: string | undefined) {
  const trimmed = cleanText(value, 500);
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

async function fetchStripeSession(sessionId: string, secret: string, fetchImpl: typeof fetch) {
  const response = await fetchImpl(
    receiptUrl(sessionId!),
    { redirect: "error", headers: { Authorization: `Bearer ${secret}` } },
  );

  let body: StripeCheckoutSession = {};
  try {
    body = await response.json() as StripeCheckoutSession;
  } catch {
    // Keep failures generic.
  }

  if (!response.ok || body.object !== "checkout.session") {
    throw new Error("INVALID_CHECKOUT_SESSION");
  }

  return body;
}

async function deterministicUuid(value: string, namespace: string) {
  const bytes = new TextEncoder().encode(`${namespace}:${value}`);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  digest[6] = (digest[6] & 0x0f) | 0x50;
  digest[8] = (digest[8] & 0x3f) | 0x80;
  const hex = Array.from(digest.slice(0, 16), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

async function supabaseInsert(
  env: WaveStarterIntakeEnv,
  table: string,
  payload: Record<string, unknown>,
  fetchImpl: typeof fetch,
) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("SUPABASE_NOT_CONFIGURED");
  }

  const response = await fetchImpl(
    `${env.SUPABASE_URL.replace(/\/$/, "")}/rest/v1/${table}`,
    {
      method: "POST",
      redirect: "error",
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=representation,resolution=ignore-duplicates",
      },
      body: JSON.stringify(payload),
    },
  );

  if (!response.ok) {
    throw new Error("Intake storage unavailable");
  }

  const rows = await response.json();
  if (!Array.isArray(rows) || rows.length > 1) throw new Error("Invalid write response");
  if (rows.length === 1 && rows[0]?.id === payload.id) return rows[0];
  if (rows.length) throw new Error("Invalid write identifier");
  // A retry can complete a partially saved handoff, but cannot overwrite the first submission.
  const url = new URL(env.SUPABASE_URL + "/rest/v1/" + table);
  url.searchParams.set("id", "eq." + payload.id);
  url.searchParams.set("select", Object.keys(payload).filter(key => key !== "status" && key !== "checkout_status").join(","));
  const existing = await fetchImpl(url.href, {redirect:"error",headers: {
    apikey:env.SUPABASE_SERVICE_ROLE_KEY, Authorization:"Bearer "+env.SUPABASE_SERVICE_ROLE_KEY
  }});
  if (!existing.ok) throw new Error("Retry lookup failed");
  const prior = await existing.json();
  if (!Array.isArray(prior) || prior.length !== 1 ||
      Object.keys(payload).some(key => !["status","checkout_status"].includes(key) &&
      JSON.stringify(prior[0]?.[key]) !== JSON.stringify(payload[key]))) throw new Error("Existing kickoff differs");
  return prior[0];
}

export async function handleWaveStarterIntake(
  request: Request,
  env: WaveStarterIntakeEnv,
  fetchImpl: typeof fetch = fetch,
) {
  if (request.method !== "POST") {
    return json({ ok: false, error: "Method not allowed." }, 405);
  }

  if (!env.STRIPE_SECRET_KEY) {
    return json({
      ok: false,
      code: "not_configured",
      error: "Stripe verification is not configured.",
    }, 503);
  }

  let input: IntakePayload;
  try {
    input = await request.json() as IntakePayload;
  } catch {
    return json({ ok: false, error: "Invalid intake payload." }, 400);
  }

  if (!input || typeof input.sessionId !== "string" || !validSessionId(input.sessionId)) {
    return json({ ok: false, error: "A valid checkout session is required." }, 400);
  }

  const contactName = cleanText(input.contactName, 120);
  const email = cleanText(input.email, 254).toLowerCase();
  const businessName = cleanText(input.businessName, 160);
  const primaryGoal = cleanText(input.primaryGoal, 1500);
  const biggestBottleneck = cleanText(input.biggestBottleneck, 1500);
  const notes = cleanText(input.notes, 3000) || null;
  const website = cleanUrl(input.website);
  const systemsUsed = Array.from(
    new Set((Array.isArray(input.systemsUsed) ? input.systemsUsed : []).map((item) => cleanText(item, 120)).filter(Boolean)),
  ).slice(0, 20);

  if (!contactName || !email || !businessName || !primaryGoal || !biggestBottleneck) {
    return json({
      ok: false,
      error: "Name, email, business name, primary goal, and biggest bottleneck are required.",
    }, 400);
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ ok: false, error: "Enter a valid email address." }, 400);
  }

  let session: StripeCheckoutSession;
  try {
    session = await fetchStripeSession(input.sessionId!, env.STRIPE_SECRET_KEY, fetchImpl);
  } catch {
    return json({ ok: false, error: "Checkout session could not be verified." }, 404);
  }

  if (!verifiedStarterEmail(session, input.sessionId!)) {
    return json({ ok: false, error: "This checkout is not a verified Wave Starter payment." }, 409);
  }

  const stripeEmail = (session.customer_details?.email ?? session.customer_email ?? "")
    .trim()
    .toLowerCase();

  if (!stripeEmail || stripeEmail !== email) {
    return json({
      ok: false,
      error: "Use the same email address that was used for the Wave Starter payment.",
    }, 409);
  }

  const buyer = await identity(authFrom(request), env, fetchImpl);
  if (!buyer || buyer.email !== stripeEmail) {
    return json({ ok: false, code: "identity_required", error: "Sign in with your verified checkout email or contact support for manual kickoff. Please do not pay again." }, 403);
  }
  const verifiedSessionId = input.sessionId!;
  const intakeId = await deterministicUuid(verifiedSessionId, "wave-starter-intake");
  const onboardingId = await deterministicUuid(verifiedSessionId, "wave-starter-onboarding");

  try {
    await supabaseInsert(env, "wave_starter_intakes", {
      id: intakeId,
      stripe_checkout_session_id: verifiedSessionId,
      contact_name: contactName,
      email,
      business_name: businessName,
      website,
      primary_goal: primaryGoal,
      biggest_bottleneck: biggestBottleneck,
      systems_used: systemsUsed,
      notes,
      status: "new",
    }, fetchImpl);

    await supabaseInsert(env, "ai_fin_onboarding", {
      id: onboardingId,
      lead_id: null,
      contact_name: contactName,
      business_name: businessName,
      email,
      recommended_product: "Wave Starter",
      recommended_package: "Wave Starter",
      next_step_type: "intake_form",
      status: "routed",
      checkout_status: "ready",
    }, fetchImpl);
  } catch {
    return json({
      ok: false,
      error: "Your payment is verified, but we could not confirm a new kickoff. If you submitted before, contact support to check your original details. Please do not pay again.",
    }, 503);
  }

  return json({
    ok: true,
    status: "received",
    intakeId,
    onboardingId,
    nextStep: "team_handoff",
  }, 201);
}

export const onRequestPost: PagesFunction<WaveStarterIntakeEnv> = async (context) =>
  handleWaveStarterIntake(context.request, context.env);
