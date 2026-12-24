/** Server-only PostgREST adapter for the proposed Toolkit table.
 * Creation of the table/bucket is separate, and this is not wired to live routes. */
import type { BuyerEnv, Entitlement, EntitlementStore } from "./toolkitBuyerRecovery.ts";
const ORIGIN = "https://mkgnyarwiscttobnytin.supabase.co";
const TABLE = ORIGIN + "/rest/v1/toolkit_entitlements";
const SELECT = "stripe_session_id,stripe_payment_intent_id,buyer_subject,revoked_at";
const validSubject = (x:string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const validSession = (x:string) => /^cs_live_[A-Za-z0-9_]{1,250}$/.test(x);
const validIntent = (x:string) => /^pi_[A-Za-z0-9_]{1,250}$/.test(x);
export function createToolkitEntitlementStore(env: BuyerEnv, fetchDb: typeof fetch = fetch): EntitlementStore {
  if ((env.SUPABASE_URL ?? "").replace(/\/$/,"") !== ORIGIN || !env.SUPABASE_SERVICE_ROLE_KEY) throw new Error("Toolkit store configuration unavailable");
  const headers = {apikey:env.SUPABASE_SERVICE_ROLE_KEY, Authorization:"Bearer "+env.SUPABASE_SERVICE_ROLE_KEY,
    "Cache-Control":"no-store", Accept:"application/json"};
  async function get(params:URLSearchParams):Promise<Entitlement[]> {
    const response=await fetchDb(TABLE+"?"+params,{headers,redirect:"error"});
    if (!response.ok) throw new Error("Toolkit store unavailable");
    const body=await response.json();
    if (!Array.isArray(body) || body.length>11) throw new Error("Toolkit store invalid result");
    return body.map(r=>{
      if (!r || typeof r.stripe_session_id!=="string" || !validSession(r.stripe_session_id) ||
        typeof r.stripe_payment_intent_id!=="string" || !validIntent(r.stripe_payment_intent_id) ||
        typeof r.buyer_subject!=="string" || !validSubject(r.buyer_subject) ||
        !(r.revoked_at===null || (typeof r.revoked_at==="string" && Number.isFinite(Date.parse(r.revoked_at)))))
        throw new Error("Toolkit store invalid row");
      return {sessionId:r.stripe_session_id,paymentIntentId:r.stripe_payment_intent_id,subject:r.buyer_subject.toLowerCase(),revoked:r.revoked_at!==null};
    });
  }
  return {
    async claim(row) {
      if (!validSubject(row.subject)||!validSession(row.sessionId)||!validIntent(row.paymentIntentId)||row.revoked!==false) return false;
      // Database's two unique constraints arbitrate duplicate/concurrent claims.
      // No merge or UPDATE on conflict; other-subject and revoked rows stand.
      const params=new URLSearchParams({on_conflict:"stripe_session_id"});
      const result=await fetchDb(TABLE+"?"+params,{method:"POST",headers:{...headers,"Content-Type":"application/json",Prefer:"resolution=ignore-duplicates,return=minimal"},
        body:JSON.stringify({stripe_session_id:row.sessionId,stripe_payment_intent_id:row.paymentIntentId,buyer_subject:row.subject}),redirect:"error"});
      // A concurrent insert can collide on either unique constraint.
      // A 409 alone never grants access. Read back the exact active binding below.
      if (!result.ok) {
        if (result.status !== 409) return false;
        const conflict=await result.json().catch(() => null);
        if (!conflict || typeof conflict !== 'object' || !('code' in conflict) || conflict.code !== '23505') return false;
      }
      const confirmed=await get(new URLSearchParams({select:SELECT,stripe_session_id:"eq."+row.sessionId,stripe_payment_intent_id:"eq."+row.paymentIntentId,buyer_subject:"eq."+row.subject,revoked_at:"is.null",limit:"2"}));
      return confirmed.length===1 && confirmed[0].subject===row.subject && confirmed[0].sessionId===row.sessionId &&
        confirmed[0].paymentIntentId===row.paymentIntentId && !confirmed[0].revoked;
    },
    async findBySubject(subject) {
      if (!validSubject(subject)) return [];
      const rows=await get(new URLSearchParams({select:SELECT,buyer_subject:"eq."+subject,revoked_at:"is.null",order:"created_at.desc",limit:"11"}));
      if (rows.some(r=>r.subject!==subject||r.revoked)) throw new Error("Toolkit store returned another subject");
      return rows;
    }
  };
}
