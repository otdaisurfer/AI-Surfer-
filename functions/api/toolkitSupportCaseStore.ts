/** Private candidate. Only use server-side with the proposed restricted RPCs. */
import type { ApprovedToolkitSupportCase, BuyerEnv, ToolkitSupportCaseSource } from "./toolkitBuyerRecovery.ts";
import { validCheckoutSessionId } from "./toolkitPurchase.ts";

const ORIGIN = "https://mkgnyarwiscttobnytin.supabase.co";
const CASE_ID = /^[a-f0-9]{32}$/;
const SUBJECT = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const INTENT = /^pi_[A-Za-z0-9_]{1,250}$/;
export async function boundedJson(body: ReadableStream<Uint8Array> | null, limit: number): Promise<unknown> {
  if (!body) throw Error("Missing JSON");
  const reader = body.getReader();
  const decoder = new TextDecoder("utf-8", {fatal:true});
  let text = "", bytes = 0;
  try {
    while (true) {
      const {value,done} = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > limit) { await reader.cancel(); throw Error("JSON limit"); }
      text += decoder.decode(value,{stream:true});
    }
    text += decoder.decode();
    return JSON.parse(text);
  } finally { reader.releaseLock(); }
}
export function createToolkitSupportCaseStore(env: BuyerEnv, fetchDb: typeof fetch = fetch): ToolkitSupportCaseSource {
  if ((env.SUPABASE_URL ?? "").replace(/\/$/,"") !== ORIGIN || !env.SUPABASE_SERVICE_ROLE_KEY) throw Error("Recovery unavailable");
  const headers = {apikey:env.SUPABASE_SERVICE_ROLE_KEY, Authorization:"Bearer "+env.SUPABASE_SERVICE_ROLE_KEY,
    "Content-Type":"application/json", Accept:"application/json", "Cache-Control":"no-store"};
  async function rpc(name:"toolkit_support_find"|"toolkit_support_claim", fields:Record<string,unknown>) {
    const r = await fetchDb(ORIGIN+"/rest/v1/rpc/"+name,{method:"POST",headers,body:JSON.stringify(fields),redirect:"error"});
    if (!r.ok || r.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json") throw Error("Recovery unavailable");
    return boundedJson(r.body,4096);
  }
  return {
    async findApprovedCase(caseId,subject) {
      if (!CASE_ID.test(caseId)||!SUBJECT.test(subject)) return null;
      const value = await rpc("toolkit_support_find",{p_case_id:caseId,p_buyer_subject:subject});
      if (!value || typeof value !== "object" || Array.isArray(value)) return null;
      const r = value as Record<string,unknown>;
      if (r.caseId !== caseId || r.buyerSubject !== subject || r.status !== "approved" ||
        typeof r.resolvedStripeSession !== "string" || !validCheckoutSessionId(r.resolvedStripeSession) ||
        typeof r.approvedAt !== "number" || !Number.isSafeInteger(r.approvedAt) ||
        typeof r.expiresAt !== "number" || !Number.isSafeInteger(r.expiresAt)) return null;
      return {caseId,buyerSubject:subject,resolvedStripeSession:r.resolvedStripeSession,status:"approved",
        approvedAt:r.approvedAt,expiresAt:r.expiresAt};
    },
    async claimIfStillApproved(expected:ApprovedToolkitSupportCase,row) {
      if (!CASE_ID.test(expected.caseId) || !SUBJECT.test(row.subject) || expected.buyerSubject!==row.subject ||
        expected.status!=="approved" || expected.resolvedStripeSession!==row.sessionId ||
        !validCheckoutSessionId(row.sessionId) || !INTENT.test(row.paymentIntentId) || row.revoked!==false ||
        !Number.isSafeInteger(expected.approvedAt)||!Number.isSafeInteger(expected.expiresAt)) return false;
      // Single RPC: the database, not this process, owns the compare-and-claim transaction.
      return await rpc("toolkit_support_claim",{p_case_id:expected.caseId,p_buyer_subject:row.subject,
        p_session:row.sessionId,p_intent:row.paymentIntentId,p_approved_at_ms:expected.approvedAt,
        p_expires_at_ms:expected.expiresAt}) === true;
    }
  };
}
