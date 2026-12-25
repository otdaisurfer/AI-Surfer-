import assert from 'node:assert/strict';
import {test,beforeEach} from 'node:test';
import {recoverFromApprovedSupportCase, verifiedRecoveredEdition} from '../functions/api/toolkitBuyerRecovery.ts';
import {resetToolkitPurchaseGuards} from '../functions/api/toolkitPurchase.ts';

const A='10000000-0000-4000-8000-000000000001',B='10000000-0000-4000-8000-000000000002';
const ID='aaaabbbbccccddddeeeeffff00001111', SID='cs_live_fictional_67', PI='pi_fictional_67';
const EMAIL='fictional-buyer@example.invalid';
const ENV={SUPABASE_URL:'https://mkgnyarwiscttobnytin.supabase.co',SUPABASE_ANON_KEY:'fixture-only',STRIPE_SECRET_KEY:'fixture-only'};
const user=(id=A, email=EMAIL)=>({id,email,aud:'authenticated',is_anonymous:false,email_confirmed_at:'2026-01-01T00:00:00Z'});
const payment=()=>({id:SID,object:'checkout.session',livemode:true,mode:'payment',amount_total:6700,amount_subtotal:6700,currency:'usd',payment_status:'paid',status:'complete',customer_details:{email:EMAIL},payment_link:'plink_1Ulj4FEx9w41hLck5MDz2TaD',line_items:{has_more:false,data:[{quantity:1,price:{id:'price_1Ulj4CEx9w41hLckYnUenoeS',unit_amount:6700,currency:'usd',product:'prod_VnJhEUUkRv1B9w'}}]},payment_intent:{id:PI,object:'payment_intent',livemode:true,status:'succeeded',currency:'usd',amount_received:6700,latest_charge:{id:'ch_fictional',object:'charge',livemode:true,paid:true,captured:true,status:'succeeded',amount:6700,currency:'usd',refunded:false,amount_refunded:0,disputed:false}}});
function fixture(){
 const now=Date.now();
 const c={caseRecord:{caseId:ID,buyerSubject:A,resolvedStripeSession:SID,status:'approved',approvedAt:now-1000,expiresAt:now+60_000},receipt:payment(),authUsers:{a:user(),b:user(B,'other@example.invalid'),same:user(B)},calls:{auth:0,case:0,stripe:0,claim:0,storage:0},rows:[]};
 c.providers={
  auth:async(url,opt)=>{c.calls.auth++;assert.equal(url,ENV.SUPABASE_URL+'/auth/v1/user');assert.equal(opt.redirect,'error');const u=c.authUsers[opt.headers.Authorization.slice(7)];return u?Response.json(u):new Response(null,{status:401})},
  stripe:async(url,opt)=>{c.calls.stripe++;assert.equal(new URL(url).origin,'https://api.stripe.com');assert.equal(new URL(url).pathname,'/v1/checkout/sessions/'+SID);assert.equal(opt.redirect,'error');return c.receipt?Response.json(c.receipt):new Response(null,{status:404})},
  storage:async()=>{c.calls.storage++;throw Error('no file reads on claim')}
 };
 c.cases={
  findApprovedCase:async(id,subject)=>{c.calls.case++;assert.equal(id,ID);assert.ok([A,B].includes(subject));return c.caseRecord?{...c.caseRecord}:null},
  // Synthetic synchronous compare-and-claim; a real DB transaction remains unimplemented.
  claimIfStillApproved:async(expected,row)=>{const current=c.caseRecord;if(!current||current.status!=='approved'||current.expiresAt<=Date.now()||Object.keys(expected).some(k=>expected[k]!==current[k])||current.buyerSubject!==row.subject||current.resolvedStripeSession!==row.sessionId)return false;return c.store.claim(row)}
 };
 c.store={
  claim:async(row)=>{c.calls.claim++;const prior=c.rows.find(r=>r.sessionId===row.sessionId||r.paymentIntentId===row.paymentIntentId);if(prior)return prior.sessionId===row.sessionId&&prior.paymentIntentId===row.paymentIntentId&&prior.subject===row.subject&&!prior.revoked;c.rows.push({...row});return true},
  findBySubject:async(subject)=>c.rows.filter(r=>r.subject===subject)
 };
 c.recover=(token='a',id=ID,env=ENV)=>recoverFromApprovedSupportCase(token,id,env,c.providers,c.cases);
 return c;
}
beforeEach(()=>resetToolkitPurchaseGuards());
globalThis.fetch=async()=>{throw Error('No external connections in tests')};
test('owner-approved synthetic receipt for signed-in buyer; recovery needs no checkout return URL',async()=>{const c=fixture();assert.equal(await c.recover(),true);assert.deepEqual(c.rows,[{sessionId:SID,paymentIntentId:PI,subject:A,revoked:false}]);assert.equal(c.calls.storage,0);assert.equal(await verifiedRecoveredEdition('a',ENV,c.store,c.providers),'essential')});
test('unknown/malformed case identifier rejected before any provider lookup',async()=>{for(const id of [null,'',SID,'a'.repeat(31),'a'.repeat(33),'Z'.repeat(32)]){const c=fixture();assert.equal(await c.recover('a',id),false);assert.deepEqual(c.calls,{auth:0,case:0,stripe:0,claim:0,storage:0})}});
test('signed out or forged auth cannot look up a support case',async()=>{for(const token of [null,'forged']){const c=fixture();assert.equal(await c.recover(token),false);assert.equal(c.calls.case,0);assert.equal(c.calls.stripe,0);assert.equal(c.calls.claim,0)}});
test('unconfirmed/auth-anonymous buyer denied',async()=>{for(const changed of [{email_confirmed_at:null},{is_anonymous:true}]){const c=fixture();Object.assign(c.authUsers.a,changed);assert.equal(await c.recover(),false);assert.equal(c.calls.case,0)}});
test('other subject cannot use a case even with same verified email',async()=>{for(const token of ['b','same']){const c=fixture();assert.equal(await c.recover(token),false);assert.equal(c.calls.stripe,0);assert.equal(c.calls.claim,0)}});
test('missing, pending, denied, revoked cases do not resolve Stripe receipt',async()=>{for(const status of [null,'pending','denied','revoked']){const c=fixture();if(status)c.caseRecord.status=status;else c.caseRecord=null;assert.equal(await c.recover(),false);assert.equal(c.calls.stripe,0);assert.equal(c.calls.claim,0)}});
test('malformed or expired approval timing fails closed',async()=>{for(const mutate of [r=>r.expiresAt=Date.now()-1,r=>r.approvedAt=Date.now()+10000,r=>r.expiresAt=Date.now()+25*3600000,r=>r.approvedAt=NaN,r=>r.approvedAt=0,r=>r.expiresAt=Infinity,r=>r.caseId='b'.repeat(32),r=>r.resolvedStripeSession='cs_test_fictional']){const c=fixture();mutate(c.caseRecord);assert.equal(await c.recover(),false);assert.equal(c.calls.stripe,0);assert.equal(c.calls.claim,0)}});
test('right subject but wrong purchaser email cannot recover',async()=>{const c=fixture();c.receipt.customer_details.email='other@example.invalid';assert.equal(await c.recover(),false);assert.equal(c.calls.claim,0)});
test('support approval does not override unpaid, wrong product or refund/dispute evidence',async()=>{for(const mutate of [r=>r.payment_status='unpaid',r=>r.line_items.data[0].price.product='wrong',r=>r.payment_intent.latest_charge.refunded=true,r=>r.payment_intent.latest_charge.amount_refunded=1,r=>r.payment_intent.latest_charge.disputed=true,r=>r.livemode=false]){const c=fixture();mutate(c.receipt);assert.equal(await c.recover(),false);assert.equal(c.calls.claim,0)}});
test('revocation or altered approval before final claim fails closed',async()=>{for(const mutate of [r=>r.status='revoked',r=>r.buyerSubject=B,r=>r.resolvedStripeSession='cs_live_other',r=>r.expiresAt-=1]){const c=fixture(),prior=c.providers.stripe;c.providers.stripe=async(...args)=>{const res=await prior(...args);mutate(c.caseRecord);return res};assert.equal(await c.recover(),false);assert.equal(c.calls.claim,0)}});
test('repeated or concurrent approved recovery stays bound and idempotent',async()=>{const c=fixture();assert.deepEqual(await Promise.all([c.recover(),c.recover(),c.recover()]),[true,true,true]);assert.equal(c.rows.length,1);assert.equal(c.calls.storage,0)});
test('prior revocation or another subject grant is never reassigned',async()=>{for(const row of [{sessionId:SID,paymentIntentId:PI,subject:A,revoked:true},{sessionId:SID,paymentIntentId:PI,subject:B,revoked:false},{sessionId:'cs_live_other',paymentIntentId:PI,subject:B,revoked:false}]){const c=fixture();c.rows.push(row);assert.equal(await c.recover(),false);assert.equal(c.rows.length,1);assert.deepEqual(c.rows[0],row)}});
test('provider, support-store or grant-store failure is denied',async()=>{for(const slot of ['auth','stripe','cases','store']){const c=fixture(),fail=async()=>{throw Error('fixture outage')};if(slot==='cases')c.cases.findApprovedCase=fail;else if(slot==='store')c.store.claim=fail;else c.providers[slot]=fail;assert.equal(await c.recover(),false);assert.equal(c.rows.length,0)}});
test('wrong Supabase project or missing credential rejected before case lookup',async()=>{for(const env of [{...ENV,SUPABASE_URL:'https://not-the-project.invalid'},{...ENV,SUPABASE_ANON_KEY:undefined}]){const c=fixture();assert.equal(await c.recover('a',ID,env),false);assert.deepEqual(c.calls,{auth:0,case:0,stripe:0,claim:0,storage:0})}});

test('case revoked at atomic claim boundary does not create entitlement',async()=>{const c=fixture(),prior=c.cases.claimIfStillApproved;c.cases.claimIfStillApproved=async(...args)=>{c.caseRecord.status='revoked';return prior(...args)};assert.equal(await c.recover(),false);assert.equal(c.rows.length,0);assert.equal(c.calls.claim,0)});
test('missing atomic adapter does not fall back to an unguarded grant',async()=>{const c=fixture();delete c.cases.claimIfStillApproved;assert.equal(await c.recover(),false);assert.equal(c.rows.length,0);assert.equal(c.calls.claim,0)});
