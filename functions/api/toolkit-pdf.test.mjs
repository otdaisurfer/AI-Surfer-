// @vitest-environment node
import assert from 'node:assert/strict';
import {test,beforeEach,afterEach} from 'vitest';
import {createHash} from 'node:crypto';
import {handleToolkitLanding} from './toolkitLanding.ts';
import {handleToolkitSession} from './toolkit-session.ts';
import {handleToolkitPdf} from './toolkit-pdf.ts';
import {recoverFromVerifiedReceipt} from './toolkitBuyerRecovery.ts';
import {issueToolkitGrant} from './toolkitGrant.ts';
import {resetToolkitPurchaseGuards} from './toolkitPurchase.ts';
import {handleRouteStatus} from '../route-status.ts';

const originalFetch=globalThis.fetch;
beforeEach(()=>{globalThis.fetch=async()=>{throw Error('External network disabled')};});
afterEach(()=>{globalThis.fetch=originalFetch;});
const BASE='https://aisurfer.surf';
const PDF=Buffer.from('%PDF-1.7\nSYNTHETIC CI FIXTURE ONLY\n%%EOF');
const HASH=createHash('sha256').update(PDF).digest('hex');
const ENV={SUPABASE_URL:'https://mkgnyarwiscttobnytin.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'fictional_storage',SUPABASE_ANON_KEY:'fictional_auth',STRIPE_SECRET_KEY:'fictional_stripe',TOOLKIT_PDF_SHA256:HASH,TOOLKIT_GRANT_SECRET:'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'};
const A='12345678-1234-1234-1234-123456789012',B='22345678-1234-1234-1234-123456789012';
const IDs=['cs_live_demo67','cs_live_demo97'];
const paid=(sid)=>{
 const complete=sid===IDs[1], amount=complete?9700:6700;
 return {id:sid,object:'checkout.session',livemode:true,mode:'payment',amount_total:amount,amount_subtotal:amount,currency:'usd',payment_status:'paid',status:'complete',customer_details:{email:'buyer@example.invalid'},payment_link:complete?'plink_1Ulj4EEx9w41hLckI0ibk5oJ':'plink_1Ulj4FEx9w41hLck5MDz2TaD',line_items:{has_more:false,data:[{quantity:1,price:{id:complete?'price_1Ulj4BEx9w41hLckgqvUhvDX':'price_1Ulj4CEx9w41hLckYnUenoeS',unit_amount:amount,currency:'usd',product:'prod_VnJhEUUkRv1B9w'}}]},payment_intent:{id:complete?'pi_demo97':'pi_demo67',object:'payment_intent',livemode:true,status:'succeeded',currency:'usd',amount_received:amount,latest_charge:{id:'ch_demo',object:'charge',livemode:true,paid:true,captured:true,status:'succeeded',amount,currency:'usd',refunded:false,amount_refunded:0,disputed:false}}};
};
function req(path,token=null,cookie=null,method='GET',extra={},body=null){
 const headers={...extra};
 if(token) headers.Authorization='Bearer '+token;
 if(cookie) headers.Cookie=cookie;
 return new Request(BASE+path,{method,headers,body});
}
function fixture(){
 const rows=[];
 const revokeAll=()=>{for(const row of rows)row.revoked=true;};
 const sessions=new Map(IDs.map(id=>[id,paid(id)]));
 const identities={a:{id:A,email:'buyer@example.invalid',aud:'authenticated',is_anonymous:false,email_confirmed_at:'2026-01-01T00:00:00Z'},b:{id:B,email:'other@example.invalid',aud:'authenticated',is_anonymous:false,email_confirmed_at:'2026-01-01T00:00:00Z'},same:{id:B,email:'buyer@example.invalid',aud:'authenticated',is_anonymous:false,email_confirmed_at:'2026-01-01T00:00:00Z'},unconfirmed:{id:A,email:'buyer@example.invalid',aud:'authenticated',is_anonymous:false,email_confirmed_at:null}};
 const hits={auth:0,stripe:0,storage:0,claims:0};
 const store={async claim(r){hits.claims++;const existing=rows.find(x=>x.sessionId===r.sessionId||x.paymentIntentId===r.paymentIntentId);if(!existing){rows.push({...r});return true;}return !existing.revoked&&existing.sessionId===r.sessionId&&existing.paymentIntentId===r.paymentIntentId&&existing.subject===r.subject;},async findBySubject(s){return rows.filter(r=>r.subject===s&&!r.revoked).map(r=>({...r}));}};
 const providers={
 auth:async(u,o)=>{hits.auth++;assert.equal(u,ENV.SUPABASE_URL+'/auth/v1/user');assert.equal(o.redirect,'error');const a=identities[o.headers.Authorization.slice(7)];return a?Response.json(a):new Response(null,{status:401});},
 stripe:async(u,o)=>{hits.stripe++;const url=new URL(u);assert.equal(url.origin,'https://api.stripe.com');assert.deepEqual(url.searchParams.getAll('expand[]'),['line_items','payment_intent.latest_charge']);assert.equal(o.redirect,'error');const s=sessions.get(url.pathname.split('/').at(-1));return s?Response.json(s):new Response(null,{status:404});},
 storage:async(u,o)=>{hits.storage++;assert.equal(u,ENV.SUPABASE_URL+'/storage/v1/object/authenticated/toolkit-paid/complete/revisions/'+ HASH +'/approved-28-page.pdf');assert.equal(o.headers.Authorization,'Bearer '+ENV.SUPABASE_SERVICE_ROLE_KEY);assert.equal(o.redirect,'error');return new Response(PDF,{headers:{'Content-Type':'application/pdf','Content-Length':String(PDF.length)}});}
 };
 const deps={store,providers};
 return {revokeAll,store,providers,deps,identities,sessions,hits,count:()=>rows.length,status:(token='a',cookie=null)=>handleToolkitSession(req('/api/toolkit-session',token,cookie),ENV,deps),claim:(token='a',cookie=null,extra={Origin:BASE})=>handleToolkitSession(req('/api/toolkit-session',token,cookie,'POST',extra),ENV,deps),pdf:(token='a',cookie=null,file='bundle',method='GET')=>handleToolkitPdf(req('/api/toolkit-pdf?file='+file,token,cookie,method),ENV,deps)};
}
async function sealed(sid=IDs[0],path='/toolkit-download'){
 const r=await handleToolkitLanding(req(path+'?session_id='+sid+'&utm_source=stripe'),ENV);
 assert.equal(r.status,303);assert.equal(r.headers.get('Location'),BASE+path+'?utm_source=stripe');
 assert.equal(r.headers.get('Referrer-Policy'),'no-referrer');
 assert.equal(r.headers.get('Cache-Control'),'private, no-store');
 const cookie=r.headers.get('Set-Cookie');assert.match(cookie,/Max-Age=900; Path=\/; Secure; HttpOnly; SameSite=Lax/);assert.ok(!cookie.includes(sid));
 return cookie.split(';')[0];
}
function deny(r,status){assert.equal(r.status,status);assert.notEqual(r.headers.get('Content-Type'),'application/pdf');assert.equal(r.headers.get('Cache-Control'),'private, no-store');}
beforeEach(()=>resetToolkitPurchaseGuards());
for(const [sid,path,edition] of [[IDs[0],'/toolkit-download','essential'],[IDs[1],'/toolkit-access','complete']]){
 test(edition+': actual return, authenticated claim, exact PDF both aliases',async()=>{
  const c=fixture(),cookie=await sealed(sid,path);
  deny(await c.pdf(null,cookie),401);deny(await c.pdf('a',cookie),403);assert.equal(c.hits.storage,0);
  const claim=await c.claim('a',cookie);assert.equal(claim.status,200);assert.match(claim.headers.get('Set-Cookie'),/Max-Age=0/);assert.equal(c.count(),1);
  assert.deepEqual(await (await c.status()).json(),{verified:true,edition});
  for(const file of ['toolkit','bundle']){const r=await c.pdf('a',null,file);assert.equal(r.status,200);assert.equal(r.headers.get('Content-Type'),'application/pdf');assert.equal(r.headers.get('Content-Length'),String(PDF.length));assert.match(r.headers.get('Content-Disposition'),/^attachment/);assert.equal(r.headers.get('Vary'),'Authorization, Cookie');assert.equal(r.headers.get('Cache-Control'),'private, no-store');assert.deepEqual(Buffer.from(await r.arrayBuffer()),PDF);}
 });
}
test('HEAD checkout strips session without cookie or provider use',async()=>{const r=await handleToolkitLanding(req('/toolkit-access?session_id='+IDs[0],null,null,'HEAD'),ENV);assert.equal(r.status,303);assert.equal(r.headers.get('Set-Cookie'),null);});
test('missing checkout session leaves clean landing, not paid access',async()=>{assert.equal(await handleToolkitLanding(req('/toolkit-download'),ENV),null);const c=fixture();deny(await c.status(),403);deny(await c.claim(),409);deny(await c.pdf(),403);assert.equal(c.hits.stripe,0);assert.equal(c.hits.storage,0);});
test('simulated verified support recovery works after missing return URL without repurchase',async()=>{const c=fixture();assert.equal(await recoverFromVerifiedReceipt('a',IDs[1],ENV,c.store,c.providers),true);assert.deepEqual(await(await c.status()).json(),{verified:true,edition:'complete'});assert.deepEqual(Buffer.from(await(await c.pdf()).arrayBuffer()),PDF);assert.equal(c.count(),1);});
test('duplicate or malformed query clears old sealed reference',async()=>{for(const q of ['session_id='+IDs[0]+'&session_id='+IDs[1],'session_id=cs_test_example']){const r=await handleToolkitLanding(req('/toolkit-access?'+q),ENV);assert.equal(r.status,303);assert.match(r.headers.get('Set-Cookie'),/Max-Age=0/);assert.ok(!r.headers.get('Location').includes('session_id'));}});
test('anonymous cookie cannot claim, check or download',async()=>{const c=fixture(),cookie=await sealed();deny(await c.claim(null,cookie),401);deny(await c.status(null,cookie),401);deny(await c.pdf(null,cookie),401);assert.deepEqual(c.hits,{auth:0,stripe:0,storage:0,claims:0});});
test('wrong verified buyer email cannot claim copied receipt',async()=>{const c=fixture(),cookie=await sealed();deny(await c.claim('b',cookie),403);deny(await c.pdf('b',cookie),403);assert.equal(c.count(),0);assert.equal(c.hits.storage,0);});
test('same email different subject cannot rebind or read an existing entitlement',async()=>{const c=fixture(),cookie=await sealed();assert.equal((await c.claim('a',cookie)).status,200);deny(await c.claim('same',cookie),403);deny(await c.pdf('same',cookie),403);assert.equal(c.count(),1);assert.equal(c.hits.storage,0);});
test('verified support claim is idempotent across repeat/colliding references',async()=>{const c=fixture(),cookie=await sealed();assert.deepEqual(await Promise.all([c.claim('a',cookie),c.claim('a',cookie),c.claim('a',cookie)]).then(rs=>rs.map(r=>r.status)),[200,200,200]);assert.equal(c.count(),1);c.sessions.get(IDs[1]).payment_intent.id='pi_demo67';deny(await c.claim('a',await sealed(IDs[1],'/toolkit-access')),403);assert.equal(c.count(),1);});
test('forged/expired/unconfirmed auth denies before Stripe lookup',async()=>{const c=fixture(),cookie=await sealed();for(const token of ['forged_or_expired','unconfirmed']){deny(await c.claim(token,cookie),403);deny(await c.pdf(token,cookie),403);}assert.equal(c.hits.stripe,0);assert.equal(c.hits.storage,0);});
test('cross origin, missing origin and caller body denied before claim',async()=>{const c=fixture(),cookie=await sealed();for(const origin of ['https://other.invalid',undefined]){deny(await c.claim('a',cookie,origin?{Origin:origin}:{}),403);}deny(await handleToolkitSession(req('/api/toolkit-session','a',cookie,'POST',{Origin:BASE},JSON.stringify({email:'buyer@example.invalid',session_id:IDs[0]})),ENV,c.deps),403);assert.equal(c.hits.claims,0);assert.equal(c.hits.stripe,0);});
test('legacy URL and unsafe file query refused',async()=>{const c=fixture(),cookie=await sealed();for(const q of ['file=toolkit&session_id='+IDs[0],'file=toolkit&token=old','file=../secret','file=toolkit&file=bundle','file=secret','']){deny(await handleToolkitPdf(req('/api/toolkit-pdf?'+q,'a',cookie),ENV,c.deps),404);}deny(await handleToolkitSession(req('/api/toolkit-session?session_id='+IDs[0],'a',cookie),ENV,c.deps),400);assert.equal(c.hits.storage,0);assert.equal(c.hits.stripe,0);});
test('tampered, expired, duplicate receipt cookies do not claim',async()=>{const c=fixture(),valid=await sealed(),expired=(await issueToolkitGrant(IDs[0],ENV,Date.now()-901000)).split(';')[0];const tampered=valid.slice(0,valid.indexOf('.')+1)+(valid[valid.indexOf('.')+1]==='A'?'B':'A')+valid.slice(valid.indexOf('.')+2);for(const cookie of [expired,tampered,valid+'; '+valid])deny(await c.claim('a',cookie),409);assert.equal(c.hits.stripe,0);assert.equal(c.count(),0);});
for(const [name,mutate] of [
 ['unpaid',s=>s.payment_status='unpaid'],['incomplete',s=>s.status='open'],['non-USD',s=>s.currency='eur'],['AEO link',s=>s.payment_link='plink_other'],['wrong product',s=>s.line_items.data[0].price.product='prod_other'],['wrong price',s=>s.line_items.data[0].price.id='price_other'],['wrong subtotal',s=>s.amount_subtotal=1],['wrong quantity',s=>s.line_items.data[0].quantity=2],['incomplete lines',s=>s.line_items.has_more=true],['wrong session',s=>s.id='cs_live_wrong'],['subscription',s=>s.mode='subscription'],['test mode',s=>s.livemode=false],['unpaid intent',s=>s.payment_intent.status='requires_action'],['uncaptured',s=>s.payment_intent.latest_charge.captured=false],['wrong captured amount',s=>s.payment_intent.amount_received=1],['missing email',s=>s.customer_details.email=null]]){
 test(name+' cannot create any entitlement',async()=>{const c=fixture(),cookie=await sealed();mutate(c.sessions.get(IDs[0]));deny(await c.claim('a',cookie),403);deny(await c.pdf(),403);assert.equal(c.count(),0);assert.equal(c.hits.storage,0);});
}
for(const [name,mutate] of [['partial refund',s=>s.payment_intent.latest_charge.amount_refunded=100],['full refund',s=>s.payment_intent.latest_charge.refunded=true],['dispute',s=>s.payment_intent.latest_charge.disputed=true]]){
 test(name+' after valid claim blocks every later download',async()=>{const c=fixture();assert.equal((await c.claim('a',await sealed())).status,200);mutate(c.sessions.get(IDs[0]));deny(await c.pdf(),403);deny(await c.status(),403);assert.equal(c.hits.storage,0);});
}
test('revoked grant cannot be reactivated and does not serve',async()=>{const c=fixture(),cookie=await sealed();assert.equal((await c.claim('a',cookie)).status,200);c.revokeAll();deny(await c.claim('a',cookie),403);deny(await c.pdf(),403);assert.equal(c.count(),1);});
test('wrong config prevents data transfer',async()=>{const c=fixture();for(const changes of [{STRIPE_SECRET_KEY:undefined},{SUPABASE_ANON_KEY:undefined},{SUPABASE_SERVICE_ROLE_KEY:undefined},{SUPABASE_URL:'https://wrong.invalid'},{TOOLKIT_PDF_SHA256:undefined}])deny(await handleToolkitPdf(req('/api/toolkit-pdf?file=bundle','a'),{...ENV,...changes},c.deps),503);assert.equal(c.hits.auth+c.hits.stripe+c.hits.storage,0);});
test('storage hash type length and absence fail closed after verified payment',async()=>{const c=fixture();assert.equal((await c.claim('a',await sealed())).status,200);for(const response of [new Response(Buffer.concat([PDF,Buffer.from('x')]),{headers:{'Content-Type':'application/pdf'}}),new Response(PDF,{headers:{'Content-Type':'text/html'}}),new Response(PDF,{headers:{'Content-Type':'application/pdf','Content-Length':String(6*1024*1024)}}),new Response(null,{status:404})]){const deps={...c.deps,providers:{...c.providers,storage:async()=>response}};deny(await handleToolkitPdf(req('/api/toolkit-pdf?file=bundle','a'),ENV,deps),403);}});
test('provider and DB failure denies access',async()=>{const c=fixture();assert.equal((await c.claim('a',await sealed())).status,200);const fail=async()=>{throw Error('mock outage')};for(const type of ['auth','stripe','storage'])deny(await handleToolkitPdf(req('/api/toolkit-pdf?file=bundle','a'),ENV,{...c.deps,providers:{...c.providers,[type]:fail}}),403);deny(await handleToolkitPdf(req('/api/toolkit-pdf?file=bundle','a'),ENV,{...c.deps,store:{...c.store,findBySubject:fail}}),403);});
test('HEAD is protected, body empty, length correct',async()=>{const c=fixture();assert.equal((await c.claim('a',await sealed())).status,200);const yes=await c.pdf('a',null,'bundle','HEAD');assert.equal(yes.status,200);assert.equal(yes.headers.get('Content-Length'),String(PDF.length));assert.equal(await yes.text(),'');const no=await c.pdf(null,null,'bundle','HEAD');deny(no,401);assert.equal(await no.text(),'');});
test('per-subject Stripe guard denies after threshold (not distributed)',async()=>{const c=fixture();assert.equal((await c.claim('a',await sealed())).status,200);for(let i=0;i<19;i++)assert.equal((await c.status()).status,200);deny(await c.status(),403);assert.equal(c.hits.stripe,20);});
for(const path of ['/downloads/AI-Wave-Check-Toolkit.pdf','/downloads/AI-Wave-Check-Toolkit-and-Visibility-Report.pdf','/private-downloads/AI-Wave-Check-Toolkit.pdf','/private-downloads/AI-Wave-Check-Toolkit-and-Visibility-Report.pdf','/downloads/AI%2DWave%2DCheck%2DToolkit.pdf','/private-downloads/anything.pdf','/assets/approved-28-page.pdf','/DOWNLOADS/AI-WAVE-CHECK-TOOLKIT.PDF','/PRIVATE-DOWNLOADS/anything.pdf'])test('deny paid asset '+path+' GET/HEAD before upstream asset',async()=>{for(const method of ['GET','HEAD']){const r=await handleRouteStatus(req(path,null,null,method),async()=>{throw Error('must not consult static asset')});assert.equal(r.status,404);}});
test('clean delivery HTML no-referrer/no-cache, unrelated route unchanged',async()=>{
 const html=()=>new Response('<html><body>synthetic</body></html>',{headers:{'Content-Type':'text/html'}});
 const d=await handleRouteStatus(req('/toolkit-access'),async()=>html());assert.equal(d.status,200);assert.equal(d.headers.get('Referrer-Policy'),'no-referrer');assert.equal(d.headers.get('Cache-Control'),'private, no-store');
 const other=await handleRouteStatus(req('/pricing'),async()=>html());assert.equal(other.status,200);assert.equal(other.headers.get('Cache-Control'),null);
});
test('status response never exposes payment session or identity, and method guard denies',async()=>{
 const c=fixture();const cookie=await sealed();
 assert.deepEqual(await (await c.claim('a',cookie)).json(),{verified:true});
 const status=await (await c.status()).text();
 assert.deepEqual(JSON.parse(status),{verified:true,edition:'essential'});assert(!status.includes(IDs[0]));assert(!status.includes(A));assert(!status.includes('@'));
 for(const method of ['PUT','DELETE','OPTIONS']){const r=await handleToolkitSession(req('/api/toolkit-session','a',cookie,method),ENV,c.deps);assert.equal(r.status,405);assert.equal(r.headers.get('Allow'),'GET, POST');}
});
test('actual Pages onRequest uses default Auth + PostgREST + Stripe + private Storage adapter',async()=>{
 const c=fixture();const {onRequest:sessionEntry}=await import('./toolkit-session.ts');
 const {onRequest:pdfEntry}=await import('./toolkit-pdf.ts');
 let row=null;
 const original=globalThis.fetch;
 globalThis.fetch=async(u,o)=>{
  const url=new URL(u);
  if(url.origin==='https://api.stripe.com')return c.providers.stripe(u,o);
  assert.equal(url.origin,ENV.SUPABASE_URL);
  if(url.pathname==='/auth/v1/user')return c.providers.auth(u,o);
  if(url.pathname.startsWith('/storage/v1/object/'))return c.providers.storage(u,o);
  assert.equal(url.pathname,'/rest/v1/toolkit_entitlements');
  assert.equal(o.headers.Authorization,'Bearer '+ENV.SUPABASE_SERVICE_ROLE_KEY);
  if(o.method==='POST'){assert.equal(o.headers.Prefer,'resolution=ignore-duplicates,return=minimal');if(!row)row={...JSON.parse(o.body),revoked_at:null};return new Response(null,{status:201});}
  return Response.json(row&&url.searchParams.get('buyer_subject')==='eq.'+row.buyer_subject?[row]:[]);
 };
 try{
  const cookie=await sealed();
  assert.equal((await sessionEntry({request:req('/api/toolkit-session','a',cookie,'POST',{Origin:BASE}),env:ENV})).status,200);
  assert.equal((await sessionEntry({request:req('/api/toolkit-session','a'),env:ENV})).status,200);
  const file=await pdfEntry({request:req('/api/toolkit-pdf?file=bundle','a'),env:ENV});
  assert.equal(file.status,200);assert.deepEqual(Buffer.from(await file.arrayBuffer()),PDF);
  const no=await pdfEntry({request:req('/api/toolkit-pdf?file=bundle','b'),env:ENV});deny(no,403);assert.equal(c.hits.storage,1);
 }finally{globalThis.fetch=original;}
});

for (const total of [7100, 5000]) test('legitimate captured tax or positive discount total '+total+' preserves listed subtotal',async()=>{const c=fixture();const x=c.sessions.get(IDs[0]);x.amount_total=total;x.payment_intent.amount_received=total;x.payment_intent.latest_charge.amount=total;assert.equal((await c.claim('a',await sealed())).status,200);assert.equal((await c.pdf()).status,200);});

test('versioned object missing: fail closed without legacy fallback',async()=>{
 const c=fixture(),calls=[];assert.equal((await c.claim('a',await sealed())).status,200);
 const storage=async(u)=>{calls.push(u);return new Response(null,{status:404})};
 deny(await handleToolkitPdf(req('/api/toolkit-pdf?file=bundle','a'),ENV,{...c.deps,providers:{...c.providers,storage}}),403);
 assert.deepEqual(calls,[ENV.SUPABASE_URL+'/storage/v1/object/authenticated/toolkit-paid/complete/revisions/'+HASH+'/approved-28-page.pdf']);
});
test('invalid hash config cannot select storage or authenticate',async()=>{
 const c=fixture();for(const h of ['../approved-28-page.pdf',HASH.toUpperCase(),HASH+'/evil',HASH.slice(1),'',undefined]){
  deny(await handleToolkitPdf(req('/api/toolkit-pdf?file=bundle','a'),{...ENV,TOOLKIT_PDF_SHA256:h},c.deps),503);
 }
 assert.equal(c.hits.storage+c.hits.auth+c.hits.stripe,0);
});
test('versioned public-looking object path is blocked for GET and HEAD',async()=>{
 const path='/complete/revisions/'+HASH+'/approved-28-page.pdf';
 for(const method of ['GET','HEAD']){
  const r=await handleRouteStatus(req(path,null,null,method),async()=>{throw Error('public asset contacted')});
  assert.equal(r.status,404);
 }
});
