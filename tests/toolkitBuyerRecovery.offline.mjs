import assert from 'node:assert/strict';
import {test,beforeEach} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {recoverFromVerifiedReceipt,readRecoveredToolkit} from '../functions/api/toolkitBuyerRecovery.ts';
import {readPrivateToolkit} from '../functions/api/toolkitPrivateStorage.ts';
import {resetToolkitPurchaseGuards,verifyToolkitPurchase} from '../functions/api/toolkitPurchase.ts';
const useSynthetic=process.env.TOOLKIT_TEST_SYNTHETIC==='1';
const PDF=useSynthetic?Buffer.from('%PDF-1.7\nSYNTHETIC TEST FIXTURE ONLY\n%%EOF'):readFileSync(process.env.PRIVATE_TEST_PDF);
const DIGEST=useSynthetic?createHash('sha256').update(PDF).digest('hex'):'0df1403eaaa2109ed0070ccedab14ffd986fccabbb8f4ebee07a959c4c0c0ec7';
assert.equal(createHash('sha256').update(PDF).digest('hex'),DIGEST);
const ENV={SUPABASE_URL:'https://mkgnyarwiscttobnytin.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'fictional_storage_key',SUPABASE_ANON_KEY:'fictional_anon_key',STRIPE_SECRET_KEY:'fictional_stripe_key',TOOLKIT_PDF_SHA256:DIGEST};
const A='12345678-1234-1234-1234-123456789012', B='22345678-1234-1234-1234-123456789012';
const checkout='cs_live_demo67',checkout97='cs_live_demo97';
const paid=(session=checkout)=>{
 const complete=session===checkout97, amount=complete?9700:6700;
 return {id:session,object:'checkout.session',livemode:true,mode:'payment',amount_total:amount,amount_subtotal:amount,currency:'usd',payment_status:'paid',status:'complete',customer_details:{email:'buyer@example.invalid'},payment_link:complete?'plink_1Ulj4EEx9w41hLckI0ibk5oJ':'plink_1Ulj4FEx9w41hLck5MDz2TaD',line_items:{has_more:false,data:[{quantity:1,price:{id:complete?'price_1Ulj4BEx9w41hLckgqvUhvDX':'price_1Ulj4CEx9w41hLckYnUenoeS',unit_amount:amount,currency:'usd',product:'prod_VnJhEUUkRv1B9w'}}]},payment_intent:{id:complete?'pi_demo97':'pi_demo67',object:'payment_intent',livemode:true,status:'succeeded',currency:'usd',amount_received:amount,latest_charge:{id:'ch_demo',object:'charge',livemode:true,paid:true,captured:true,status:'succeeded',amount,currency:'usd',refunded:false,amount_refunded:0,disputed:false}}};
};
function context(){
 const db=new DatabaseSync(':memory:');
 db.exec('CREATE TABLE entitlements(session TEXT PRIMARY KEY, pi TEXT NOT NULL UNIQUE, subject TEXT NOT NULL, revoked INTEGER NOT NULL DEFAULT 0)');
 let sessions=new Map([[checkout,paid()],[checkout97,paid(checkout97)]]);
 let storageHits=0, stripeHits=0, authHits=0;
 const store={
  async claim(r){ db.prepare('INSERT INTO entitlements(session,pi,subject,revoked) VALUES(?,?,?,0) ON CONFLICT DO NOTHING').run(r.sessionId,r.paymentIntentId,r.subject);const row=db.prepare('SELECT * FROM entitlements WHERE session=? AND pi=? AND subject=? AND revoked=0').get(r.sessionId,r.paymentIntentId,r.subject);return !!row; },
  async findBySubject(subject){return db.prepare('SELECT session as sessionId,pi as paymentIntentId,subject,revoked FROM entitlements WHERE subject=?').all(subject).map(r=>({...r,revoked:!!r.revoked}));}
 };
 const authUsers={
  a:{id:A,email:'buyer@example.invalid',aud:'authenticated',is_anonymous:false,email_confirmed_at:'2026-01-01T00:00:00Z'},
  b:{id:B,email:'other@example.invalid',aud:'authenticated',is_anonymous:false,email_confirmed_at:'2026-01-01T00:00:00Z'},
  same:{id:B,email:'buyer@example.invalid',aud:'authenticated',is_anonymous:false,email_confirmed_at:'2026-01-01T00:00:00Z'},
  unconfirmed:{id:A,email:'buyer@example.invalid',aud:'authenticated',is_anonymous:false,email_confirmed_at:null},
 };
 const providers={
  auth:async(url,opts)=>{authHits++;assert.equal(url,ENV.SUPABASE_URL+'/auth/v1/user');assert.equal(opts.redirect,'error');const u=authUsers[opts.headers.Authorization.slice(7)];return u?Response.json(u):new Response(null,{status:401});},
  stripe:async(url,opts)=>{stripeHits++;assert.equal(new URL(url).origin,'https://api.stripe.com');assert.equal(opts.redirect,'error');const p=sessions.get(decodeURIComponent(new URL(url).pathname.split('/').at(-1)));return p?Response.json(p):new Response(null,{status:404});},
  storage:async(url,opts)=>{storageHits++;assert.equal(url,ENV.SUPABASE_URL+'/storage/v1/object/authenticated/toolkit-paid/complete/revisions/'+ DIGEST +'/approved-28-page.pdf');assert.equal(opts.headers.Authorization,'Bearer '+ENV.SUPABASE_SERVICE_ROLE_KEY);assert.equal(opts.redirect,'error');return new Response(PDF,{headers:{'Content-Type':'application/pdf','Content-Length':String(PDF.length)}});}
 };
 return {db,sessions,providers,store,authUsers,count:()=>db.prepare('SELECT count(*) AS n FROM entitlements').get().n,hits:()=>({storageHits,stripeHits,authHits}),claim:(token='a',session=checkout)=>recoverFromVerifiedReceipt(token,session,ENV,store,providers),download:(token='a')=>readRecoveredToolkit(token,ENV,store,providers)};
}
beforeEach(()=>resetToolkitPurchaseGuards());
globalThis.fetch=async()=>{throw new Error('Network forbidden in all tests');};
test('actual revised master verified by exact existing storage reader',async()=>{const c=context(); const b=await readPrivateToolkit(ENV,c.providers.storage);assert.deepEqual(Buffer.from(b),PDF);});
test('both existing editions receive exact same revised master without new purchase',async()=>{for(const id of [checkout,checkout97]){const c=context();assert.equal(await c.claim('a',id),true);assert.deepEqual(Buffer.from(await c.download()),PDF);}});
test('signed out and forged/expired auth denied before payment/storage',async()=>{const c=context();for(const t of [null,'forged','unconfirmed']){assert.equal(await c.claim(t),false);assert.equal(await c.download(t),null);}assert.equal(c.hits().stripeHits,0);assert.equal(c.hits().storageHits,0);});
test('verified different purchaser email denied and no entitlement written',async()=>{const c=context();assert.equal(await c.claim('b'),false);assert.equal(c.count(),0);assert.equal(await c.download('b'),null);});
test('two subjects with same email cannot rebind an existing purchase',async()=>{const c=context();assert.equal(await c.claim(),true);assert.equal(await c.claim('same'),false);assert.equal(await c.download('same'),null);assert.equal(c.count(),1);});
test('concurrent duplicate claim is idempotent and exactly one grant exists',async()=>{const c=context();assert.deepEqual(await Promise.all([c.claim(),c.claim(),c.claim()]),[true,true,true]);assert.equal(c.count(),1);});
test('recovery after empty return-url and repeated download uses durable subject row',async()=>{const c=context();assert.equal(await c.claim(),true);assert.deepEqual(Buffer.from(await c.download()),PDF);assert.deepEqual(Buffer.from(await c.download()),PDF);assert.equal(c.count(),1);assert.equal(c.hits().stripeHits,3);});
test('different session presenting already-bound payment intent cannot duplicate grant',async()=>{const c=context();assert.equal(await c.claim(),true);c.sessions.get(checkout97).payment_intent.id='pi_demo67';assert.equal(await c.claim('a',checkout97),false);assert.equal(c.count(),1);});
test('unpaid, wrong product, missing buyer email do not grant',async()=>{for(const edit of [p=>p.payment_status='unpaid',p=>p.line_items.data[0].price.product='different',p=>p.customer_details.email=null]){const c=context();edit(c.sessions.get(checkout));assert.equal(await c.claim(),false);assert.equal(c.count(),0);}});
test('refunded or disputed payment after grant denies file and no storage fetch',async()=>{for(const edit of [p=>{p.payment_intent.latest_charge.refunded=true;p.payment_intent.latest_charge.amount_refunded=6700;},p=>p.payment_intent.latest_charge.disputed=true]){const c=context();assert.equal(await c.claim(),true);edit(c.sessions.get(checkout));assert.equal(await c.download(),null);assert.equal(c.hits().storageHits,0);}});
test('revoked entitlement cannot be recovered or reactivated by reusing receipt',async()=>{const c=context();assert.equal(await c.claim(),true);c.db.exec('UPDATE entitlements SET revoked=1');assert.equal(await c.claim(),false);assert.equal(await c.download(),null);assert.equal(c.count(),1);});
test('changed account email fails live revalidation',async()=>{const c=context();assert.equal(await c.claim(),true);c.authUsers.a.email='new@example.invalid';assert.equal(await c.download(),null);});
test('wrong project and missing key deny before external calls',async()=>{const c=context();assert.equal(await recoverFromVerifiedReceipt('a',checkout,{...ENV,SUPABASE_URL:'https://wrong.invalid'},c.store,c.providers),false);assert.equal(await recoverFromVerifiedReceipt('a',checkout,{...ENV,SUPABASE_ANON_KEY:undefined},c.store,c.providers),false);assert.equal(c.hits().authHits,0);});
test('changed file bytes, wrong MIME and missing hash deny using original storage code',async()=>{const c=context();assert.equal(await c.claim(),true);for(const fixture of [new Response(Buffer.concat([PDF,Buffer.from('changed')]),{headers:{'Content-Type':'application/pdf'}}),new Response(PDF,{headers:{'Content-Type':'text/html'}}),new Response(null,{status:404})]){const p={...c.providers,storage:async()=>fixture};assert.equal(await readRecoveredToolkit('a',ENV,c.store,p),null);}assert.equal(await readRecoveredToolkit('a',{...ENV,TOOLKIT_PDF_SHA256:undefined},c.store,c.providers),null);});
test('provider or database failure fails closed',async()=>{const c=context();assert.equal(await c.claim(),true);const fail=async()=>{throw new Error('fictional outage')};for(const k of ['auth','stripe','storage'])assert.equal(await readRecoveredToolkit('a',ENV,c.store,{...c.providers,[k]:fail}),null);assert.equal(await readRecoveredToolkit('a',ENV,{...c.store,findBySubject:fail},c.providers),null);});
test('old verification response remains minimal and contains no identity or payment reference',async()=>{const c=context();assert.deepEqual(await verifyToolkitPurchase(checkout,ENV,c.providers.stripe,'legacy-test'),{ok:true,edition:'essential'});});
import {createToolkitEntitlementStore} from '../functions/api/toolkitEntitlementStore.ts';
test('PostgREST adapter claims once without overwriting and verifies exact subject/payment',async()=>{
 const calls=[];const row={stripe_session_id:checkout,stripe_payment_intent_id:'pi_demo67',buyer_subject:A,revoked_at:null};
 const adapter=createToolkitEntitlementStore(ENV,async(u,o)=>{
  calls.push([new URL(u),o]);assert.equal(new URL(u).origin,ENV.SUPABASE_URL);assert.equal(o.redirect,'error');
  return o.method==='POST'?new Response(null,{status:201}):Response.json([row]);
 });
 assert.equal(await adapter.claim({sessionId:checkout,paymentIntentId:'pi_demo67',subject:A,revoked:false}),true);
 assert.equal(calls[0][1].headers.Prefer,'resolution=ignore-duplicates,return=minimal');
 assert.deepEqual(JSON.parse(calls[0][1].body),{stripe_session_id:checkout,stripe_payment_intent_id:'pi_demo67',buyer_subject:A});
 assert.equal(calls[1][0].searchParams.get('buyer_subject'),'eq.'+A);
 assert.equal(calls[1][0].searchParams.get('revoked_at'),'is.null');
 const rows=await adapter.findBySubject(A);assert.equal(rows.length,1);assert.equal(calls[2][0].searchParams.get('limit'),'11');
});
test('PostgREST adapter rejects conflicting or inconsistent rows',async()=>{
 const row={stripe_session_id:checkout,stripe_payment_intent_id:'pi_demo67',buyer_subject:B,revoked_at:null};
 const adapter=createToolkitEntitlementStore(ENV,async(u,o)=>o.method==='POST'?new Response(null,{status:201}):Response.json([row]));
 assert.equal(await adapter.claim({sessionId:checkout,paymentIntentId:'pi_demo67',subject:A,revoked:false}),false);
 await assert.rejects(adapter.findBySubject(A));
 const duplicate=createToolkitEntitlementStore(ENV,async()=>new Response(null,{status:409}));
 assert.equal(await duplicate.claim({sessionId:checkout,paymentIntentId:'pi_demo67',subject:A,revoked:false}),false);
});
test('PostgREST adapter refuses unknown project before fetch',()=>{assert.throws(()=>createToolkitEntitlementStore({...ENV,SUPABASE_URL:'https://wrong.invalid'},()=>{throw Error('not called')}));});
