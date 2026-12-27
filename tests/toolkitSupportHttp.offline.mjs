import assert from 'node:assert/strict';
import {test,beforeEach} from 'node:test';
import {resetToolkitPurchaseGuards} from '../functions/api/toolkitPurchase.ts';
import {recoveryFixture,CASE,ENV,PDF,A,B,IDs,BASE} from './toolkitSupportHttp.fixture.mjs';
async function denied(r,status){assert.equal(r.status,status);assert.deepEqual(await r.json(),{verified:false});assert.equal(r.headers.get('Cache-Control'),'private, no-store');assert.equal(r.headers.get('Set-Cookie'),null)}
beforeEach(()=>resetToolkitPurchaseGuards());
test('approved case -> real route and RPC adapter -> verified status -> exact synthetic download, no cookie or repurchase',async()=>{
 const c=recoveryFixture();assert.equal((await c.status()).status,403);
 const response=await c.redeem();assert.equal(response.status,200);assert.deepEqual(await response.json(),{verified:true});
 assert.equal(response.headers.get('Cache-Control'),'private, no-store');assert.equal(response.headers.get('Set-Cookie'),null);
 assert.equal(c.count(),1);assert.equal(c.hits.storage,0);
 assert.deepEqual(c.requests.map(x=>x.name),['toolkit_support_find','toolkit_support_claim']);
 assert.deepEqual(await(await c.status()).json(),{verified:true,edition:'complete'});
 const p=await c.pdf();assert.equal(p.status,200);assert.deepEqual(Buffer.from(await p.arrayBuffer()),PDF);
});
test('disabled by default, wrong project and absent required key',async()=>{
 for(const env of [{...ENV,TOOLKIT_SUPPORT_RECOVERY_ENABLED:undefined},{...ENV,SUPABASE_URL:'https://other.invalid'},{...ENV,SUPABASE_SERVICE_ROLE_KEY:undefined}]){
  const c=recoveryFixture();await denied(await c.redeem({env}),503);assert.equal(c.requests.length,0);assert.equal(c.hits.auth,0);
 }
});
test('reject cross-origin and query parameters before any providers',async()=>{for(const args of [{origin:'https://other.invalid'},{path:'/api/toolkit-support-redeem?caseId='+CASE}]){const c=recoveryFixture();await denied(await c.redeem(args),403);assert.equal(c.requests.length,0);assert.equal(c.hits.auth,0)}});
test('reject GET, missing bearer and wrong media type',async()=>{for(const [args,status] of [[{method:'GET'},405],[{token:null},401],[{contentType:'text/plain'},415]]){const c=recoveryFixture();await denied(await c.redeem(args),status);assert.equal(c.requests.length,0)}});
test('malformed, oversized or smuggled identity/payment claim rejected',async()=>{for(const body of ['broken','{}','null','[]',JSON.stringify({caseId:CASE,subject:B}),JSON.stringify({caseId:IDs[1]}),JSON.stringify({caseId:CASE,receipt:IDs[1]}),' '.repeat(400)+JSON.stringify({caseId:CASE})]){const c=recoveryFixture();await denied(await c.redeem({body}),400);assert.equal(c.requests.length,0);assert.equal(c.hits.auth,0)}});
test('signed-out forged/unconfirmed buyer never reaches RPC',async()=>{for(const token of ['forged','unconfirmed']){const c=recoveryFixture();await denied(await c.redeem({token}),403);assert.equal(c.requests.length,0);assert.equal(c.hits.stripe,0)}});
test('copied case cannot be claimed by another confirmed subject even with the same email',async()=>{for(const token of ['b','same']){const c=recoveryFixture();await denied(await c.redeem({token}),403);assert.equal(c.requests.length,1);assert.equal(c.hits.stripe,0);assert.equal(c.count(),0)}});
test('wrong returned subject or malformed/oversized RPC response fails closed',async()=>{for(const body of [{caseId:CASE,buyerSubject:B,status:'approved'},'a'.repeat(5000),{caseId:CASE,buyerSubject:A,status:'approved',resolvedStripeSession:IDs[1],approvedAt:'100',expiresAt:'200'}]){const c=recoveryFixture();c.rpc=async()=>Response.json(body);await denied(await c.redeem(),403);assert.equal(c.hits.stripe,0);assert.equal(c.count(),0)}});
test('revoked/expired case or changed approval blocks final entitlement',async()=>{for(const mutate of [r=>r.status='revoked',r=>r.expiresAt=Date.now()-1,r=>r.approvedAt--]){const c=recoveryFixture(),prior=c.providers.stripe;c.providers.stripe=async(...a)=>{const res=await prior(...a);mutate(c.record);return res};await denied(await c.redeem(),403);assert.equal(c.count(),0);assert.equal(c.requests.at(-1).name,'toolkit_support_claim')}});
test('RPC claim must return literal true; no fallback',async()=>{for(const body of ['true',1,{success:true},false]){const c=recoveryFixture(),prior=c.rpc;c.rpc=async(url,opt)=>url.endsWith('toolkit_support_claim')?Response.json(body):prior(url,opt);await denied(await c.redeem(),403);assert.equal(c.count(),0)}});
test('RPC failure or redirect never becomes grant',async()=>{for(const status of [302,401,500]){const c=recoveryFixture();c.rpc=async()=>new Response(null,{status});await denied(await c.redeem(),403);assert.equal(c.count(),0);assert.equal(c.hits.stripe,0)}});
test('replay/concurrent completion stays one grant and other buyer blocked',async()=>{const c=recoveryFixture();assert.deepEqual(await Promise.all([c.redeem(),c.redeem(),c.redeem()]).then(rs=>rs.map(r=>r.status)),[200,200,200]);assert.equal(c.count(),1);await denied(await c.redeem({token:'same'}),403);assert.equal((await c.pdf('same')).status,403);assert.equal(c.hits.storage,0)});
test('owner approval never overrides refunded payment',async()=>{const c=recoveryFixture();c.sessions.get(IDs[1]).payment_intent.latest_charge.refunded=true;await denied(await c.redeem(),403);assert.equal(c.count(),0);assert.equal(c.requests.length,1)});
test('revoked entitlement cannot be reactivated by valid approved case',async()=>{const c=recoveryFixture();c.db.prepare('INSERT INTO entitlements(session,pi,subject,revoked) VALUES(?,?,?,1)').run(IDs[1],'pi_demo97',A);await denied(await c.redeem(),403);assert.equal(c.count(),1);assert.equal(c.db.prepare('SELECT revoked FROM entitlements').get().revoked,1);assert.equal((await c.pdf()).status,403)});
test('Pages default handler selects pinned auth, Stripe and RPC adapter; no real network',async()=>{
 const c=recoveryFixture(),original=globalThis.fetch;
 try {
   globalThis.fetch=async(url,opts)=>{
     if(url.startsWith(ENV.SUPABASE_URL+'/auth/v1/user'))return c.providers.auth(url,opts);
     if(url.startsWith(ENV.SUPABASE_URL+'/rest/v1/rpc/'))return c.rpc(url,opts);
     if(url.startsWith('https://api.stripe.com/'))return c.providers.stripe(url,opts);
     throw Error('Unexpected network');
   };
   const {onRequest}=await import('../functions/api/toolkit-support-redeem.ts');
   const request=new Request(BASE+'/api/toolkit-support-redeem',{method:'POST',headers:{Authorization:'Bearer a',Origin:BASE,'Content-Type':'application/json'},body:JSON.stringify({caseId:CASE})});
   const res=await onRequest({request,env:ENV});assert.equal(res.status,200);assert.deepEqual(await res.json(),{verified:true});assert.equal(c.count(),1);
 } finally {globalThis.fetch=original}
});
