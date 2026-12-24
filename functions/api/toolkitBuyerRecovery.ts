/** Isolated server policy. Do not expose a route until auth/DB adapters and
 * rate limits are reviewed. Never call with a browser-supplied identity. */
import { verifyToolkitPurchaseEvidence, validCheckoutSessionId, type ToolkitPurchaseEnv } from "./toolkitPurchase.ts";
import { readPrivateToolkit, type ToolkitStorageEnv } from "./toolkitPrivateStorage.ts";
const ORIGIN = "https://mkgnyarwiscttobnytin.supabase.co";
export interface BuyerEnv extends ToolkitPurchaseEnv, ToolkitStorageEnv {
  SUPABASE_ANON_KEY?: string;
}
type Identity = { subject: string; email: string };
export type Entitlement = { sessionId: string; paymentIntentId: string; subject: string; revoked: boolean };
export interface EntitlementStore {
  // Must be atomic, unique on sessionId AND paymentIntentId; never reassign or
  // reactivate a revoked row. Return true for an identical active grant.
  claim(row: Entitlement): Promise<boolean>;
  // Server-only lookup, constrained to exactly the authenticated subject.
  findBySubject(subject: string): Promise<Entitlement[]>;
}
export type Providers = { auth: typeof fetch; stripe: typeof fetch; storage: typeof fetch };
const email = (v: unknown) => typeof v === "string" && v.trim().length <= 254 &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? v.trim().toLowerCase() : null;
export async function identity(token: string | null, env: BuyerEnv, fetchAuth: typeof fetch): Promise<Identity | null> {
  if (!token || token.length > 8192 || /\s/.test(token) || !env.SUPABASE_ANON_KEY ||
      (env.SUPABASE_URL ?? "").replace(/\/$/, "") !== ORIGIN) return null;
  try {
    const response = await fetchAuth(ORIGIN + "/auth/v1/user", {
      headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: "Bearer " + token, "Cache-Control": "no-store" },
      redirect: "error",
    });
    if (!response.ok) return null;
    const raw: unknown = await response.json();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const user = raw as Record<string,unknown>;
    const verifiedEmail = email(user?.email);
    // Require actual confirmed email and authenticated user returned by the
    // trusted Auth endpoint. Never trust decoded client JWT claims.
    if (!verifiedEmail || user?.aud !== "authenticated" || user?.is_anonymous !== false ||
        typeof user?.email_confirmed_at !== "string" || !Number.isFinite(Date.parse(user.email_confirmed_at)) ||
        Date.parse(user.email_confirmed_at) > Date.now() ||
        typeof user?.id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user.id)) return null;
    return {subject: user.id.toLowerCase(), email: verifiedEmail};
  } catch { return null; }
}
async function verifiedPayment(sessionId: string, user: Identity, env: BuyerEnv, providers: Providers) {
  const payment = await verifyToolkitPurchaseEvidence(sessionId, env, providers.stripe, user.subject);
  if (!payment.ok || email(payment.buyerEmail) !== user.email ||
      !/^pi_[A-Za-z0-9_]{1,250}$/.test(payment.paymentIntentId)) return null;
  return payment;
}
/** Receipt reference must be resolved by the server/authorized support flow.
 * This proof does not add an endpoint for receipt lookup or send magic links. */
export async function recoverFromVerifiedReceipt(token: string | null, resolvedStripeSession: string | null,
  env: BuyerEnv, store: EntitlementStore, providers: Providers): Promise<boolean> {
  try {
    const user = await identity(token, env, providers.auth);
    if (!user || !resolvedStripeSession) return false;
    const p = await verifiedPayment(resolvedStripeSession, user, env, providers);
    if (!p) return false;
    return await store.claim({sessionId: resolvedStripeSession, paymentIntentId:p.paymentIntentId, subject:user.subject, revoked:false});
  } catch { return false; }
}
/** Prototype only. This is intentionally not an HTTP route.
 * A later owner-authorized support workflow must authenticate the operator,
 * resolve a receipt internally, and persist a server-only approval bound to
 * the buyer's already-verified subject. Clients must never supply the session,
 * subject, dates, status, case record, or implementation of this source.
 */
export type ApprovedToolkitSupportCase = {
  caseId: string;
  buyerSubject: string;
  resolvedStripeSession: string;
  status: "approved" | "pending" | "denied" | "revoked";
  approvedAt: number;
  expiresAt: number;
};
export interface ToolkitSupportCaseSource {
  // Scoped privileged lookup, not a browser-readable table or provider search.
  findApprovedCase(caseId: string, verifiedSubject: string): Promise<ApprovedToolkitSupportCase | null>;
  // REQUIRED real adapter contract: lock/recheck the exact case and approval
  // at the database clock, then insert the exact entitlement without UPDATE
  // in ONE transaction. Enforce both unique receipt references and verified
  // subject. Do not implement this as two independent PostgREST requests.
  // There is no default/fallback adapter; failure is always denial.
  claimIfStillApproved(expected: ApprovedToolkitSupportCase, row: Entitlement): Promise<boolean>;
}
const MAX_SUPPORT_CASE_TTL = 24 * 60 * 60 * 1000;

export async function recoverFromApprovedSupportCase(
  token: string | null, caseId: string | null, env: BuyerEnv,
  providers: Providers, cases: ToolkitSupportCaseSource,
): Promise<boolean> {
  try {
    // Format reserved for cryptographically random 128-bit opaque IDs.
    // No receipt/session/email in the identifier, no anonymous case lookup.
    if (!caseId || !/^[0-9a-f]{32}$/.test(caseId)) return false;
    const user = await identity(token, env, providers.auth);
    if (!user) return false;
    const approved = await cases.findApprovedCase(caseId, user.subject);
    const now = Date.now();
    if (!approved || approved.caseId !== caseId || approved.status !== "approved" ||
        approved.buyerSubject !== user.subject ||
        !Number.isSafeInteger(approved.approvedAt) || !Number.isSafeInteger(approved.expiresAt) ||
        approved.approvedAt <= 0 || approved.approvedAt > now || approved.expiresAt <= now ||
        approved.expiresAt - approved.approvedAt > MAX_SUPPORT_CASE_TTL ||
        !validCheckoutSessionId(approved.resolvedStripeSession)) return false;
    // Approval authorizes checking this reference only. The same independently
    // verified Stripe payment/identity policy as the normal checkout still applies.
    const payment = await verifiedPayment(approved.resolvedStripeSession, user, env, providers);
    if (!payment || Date.now() >= approved.expiresAt) return false;
    // The adapter must recheck approval and perform the entitlement claim
    // atomically, including expiry and revocation while verifying payment.
    return await cases.claimIfStillApproved({ ...approved }, {
      sessionId: approved.resolvedStripeSession,
      paymentIntentId: payment.paymentIntentId, subject: user.subject, revoked: false,
    });
  } catch { return false; }
}

/** Durable subject lookup — no repurchase or return URL needed after claim.
 * Recheck payment every time; never serve on provider or DB failures. */
export async function verifiedRecoveredEdition(token: string | null, env: BuyerEnv,
  store: EntitlementStore, providers: Providers): Promise<"essential" | "complete" | null> {
  try {
    const user = await identity(token, env, providers.auth);
    if (!user) return null;
    const rows = await store.findBySubject(user.subject);
    // Bounded verification; ambiguous/high-volume histories need support.
    if (!Array.isArray(rows) || rows.length > 10) return null;
    for (const row of rows) {
      if (row.subject !== user.subject || row.revoked !== false) continue;
      const p = await verifiedPayment(row.sessionId, user, env, providers);
      if (p && p.paymentIntentId === row.paymentIntentId) return p.edition;
    }
    return null;
  } catch { return null; }
}

export async function readRecoveredToolkit(token: string | null, env: BuyerEnv,
  store: EntitlementStore, providers: Providers): Promise<Uint8Array<ArrayBuffer> | null> {
  if (!await verifiedRecoveredEdition(token, env, store, providers)) return null;
  return readPrivateToolkit(env, providers.storage);
}
