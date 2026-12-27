import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {handleToolkitSupportRedeem} from '../functions/api/toolkit-support-redeem.ts';
import {handleToolkitSession} from '../functions/api/toolkit-session.ts';
import {handleToolkitPdf} from '../functions/api/toolkit-pdf.ts';

globalThis.fetch=async()=>{throw Error('External network disabled')};
const BASE='https://aisurfer.surf';
const PDF=Buffer.from('%PDF-1.7\nSYNTHETIC TEST FIXTURE ONLY\n%%EOF');
const HASH=createHash('sha256').update(PDF).digest('hex');
assert.equal(createHash('sha256').update(PDF).digest('hex'),HASH);
const ENV={TOOLKIT_SUPPORT_RECOVERY_ENABLED:'true',SUPABASE_URL:'https://mkgnyarwiscttobnytin.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'fictional_storage',SUPABASE_ANON_KEY:'fictional_auth',STRIPE_SECRET_KEY:'fictional_stripe',TOOLKIT_PDF_SHA256:HASH,TOOLKIT_GRANT_SECRET:'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'};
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
 const db=new DatabaseSync(':memory:');
 db.exec('CREATE TABLE entitlements(session TEXT PRIMARY KEY, pi TEXT UNIQUE NOT NULL, subject TEXT NOT NULL, revoked INTEGER DEFAULT 0)');
 const sessions=new Map(IDs.map(id=>[id,paid(id)]));
 const identities={a:{id:A,email:'buyer@example.invalid',aud:'authenticated',is_anonymous:false,email_confirmed_at:'2026-01-01T00:00:00Z'},b:{id:B,email:'other@example.invalid',aud:'authenticated',is_anonymous:false,email_confirmed_at:'2026-01-01T00:00:00Z'},same:{id:B,email:'buyer@example.invalid',aud:'authenticated',is_anonymous:false,email_confirmed_at:'2026-01-01T00:00:00Z'},unconfirmed:{id:A,email:'buyer@example.invalid',aud:'authenticated',is_anonymous:false,email_confirmed_at:null}};
 const hits={auth:0,stripe:0,storage:0,claims:0};
 const store={async claim(r){hits.claims++;db.prepare('INSERT INTO entitlements(session,pi,subject) VALUES(?,?,?) ON CONFLICT DO NOTHING').run(r.sessionId,r.paymentIntentId,r.subject);return !!db.prepare('SELECT 1 FROM entitlements WHERE session=? AND pi=? AND subject=? AND revoked=0').get(r.sessionId,r.paymentIntentId,r.subject);},async findBySubject(s){return db.prepare('SELECT session AS sessionId,pi AS paymentIntentId,subject,revoked FROM entitlements WHERE subject=? AND revoked=0').all(s).map(r=>({...r,revoked:!!r.revoked}));}};
 const providers={
 auth:async(u,o)=>{hits.auth++;assert.equal(u,ENV.SUPABASE_URL+'/auth/v1/user');assert.equal(o.redirect,'error');const a=identities[o.headers.Authorization.slice(7)];return a?Response.json(a):new Response(null,{status:401});},
 stripe:async(u,o)=>{hits.stripe++;const url=new URL(u);assert.equal(url.origin,'https://api.stripe.com');assert.deepEqual(url.searchParams.getAll('expand[]'),['line_items','payment_intent.latest_charge']);assert.equal(o.redirect,'error');const s=sessions.get(url.pathname.split('/').at(-1));return s?Response.json(s):new Response(null,{status:404});},
 storage:async(u,o)=>{hits.storage++;assert.equal(u,ENV.SUPABASE_URL+'/storage/v1/object/authenticated/toolkit-paid/complete/revisions/'+HASH+'/approved-28-page.pdf');assert.equal(o.headers.Authorization,'Bearer '+ENV.SUPABASE_SERVICE_ROLE_KEY);assert.equal(o.redirect,'error');return new Response(PDF,{headers:{'Content-Type':'application/pdf','Content-Length':String(PDF.length)}});}
 };
 const deps={store,providers};
 return {db,store,providers,deps,identities,sessions,hits,count:()=>db.prepare('SELECT count(*) AS n FROM entitlements').get().n,status:(token='a',cookie=null)=>handleToolkitSession(req('/api/toolkit-session',token,cookie),ENV,deps),claim:(token='a',cookie=null,extra={Origin:BASE})=>handleToolkitSession(req('/api/toolkit-session',token,cookie,'POST',extra),ENV,deps),pdf:(token='a',cookie=null,file='bundle',method='GET')=>handleToolkitPdf(req('/api/toolkit-pdf?file='+file,token,cookie,method),ENV,deps)};
}
const CASE='aabbccddeeff00112233445566778899';
function recoveryFixture(){
 const c=fixture(),now=Date.now(),requests=[];
 c.record={caseId:CASE,buyerSubject:A,resolvedStripeSession:IDs[1],status:'approved',approvedAt:now-1000,expiresAt:now+60000};
 c.rpc=async(url,opt)=>{
   assert.equal(new URL(url).origin,ENV.SUPABASE_URL);
   assert.equal(opt.method,'POST');assert.equal(opt.redirect,'error');
   assert.equal(opt.headers.Authorization,'Bearer '+ENV.SUPABASE_SERVICE_ROLE_KEY);
   assert.equal(opt.headers.apikey,ENV.SUPABASE_SERVICE_ROLE_KEY);
   const p=JSON.parse(opt.body),name=new URL(url).pathname.split('/').at(-1);requests.push({name,p});
   if(name==='toolkit_support_find'){
      assert.deepEqual(Object.keys(p).sort(),['p_buyer_subject','p_case_id']);
      return Response.json(c.record?.caseId===p.p_case_id&&c.record.buyerSubject===p.p_buyer_subject&&c.record.status==='approved'?c.record:null);
   }
   assert.equal(name,'toolkit_support_claim');
   const r=c.record;
   assert.deepEqual(Object.keys(p).sort(),['p_approved_at_ms','p_buyer_subject','p_case_id','p_expires_at_ms','p_intent','p_session']);
   // SQLite transaction stand-in: no real PostgreSQL claims or authorization are implied.
   if(!r||r.status!=='approved'||r.expiresAt<=Date.now()||r.caseId!==p.p_case_id||r.buyerSubject!==p.p_buyer_subject||
        r.resolvedStripeSession!==p.p_session||r.approvedAt!==p.p_approved_at_ms||r.expiresAt!==p.p_expires_at_ms)return Response.json(false);
   return Response.json(await c.store.claim({sessionId:p.p_session,paymentIntentId:p.p_intent,subject:p.p_buyer_subject,revoked:false}));
 };
 c.requests=requests;
 c.redeem=({token='a',body=JSON.stringify({caseId:CASE}),method='POST',origin=BASE,contentType='application/json',path='/api/toolkit-support-redeem',env=ENV}={})=>
   handleToolkitSupportRedeem(req(path,token,null,method,{Origin:origin,'Content-Type':contentType},method==='GET'?null:body),env,{providers:c.providers,fetchDb:(...args)=>c.rpc(...args)});
 return c;
}

export {recoveryFixture,CASE,ENV,PDF,A,B,IDs,BASE};
