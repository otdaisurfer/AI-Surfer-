import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyCheckout } from './supabase/functions/membership-webhook/checkoutEligibility.ts';
import { onRequestPost } from './functions/api/checkout.ts';
import apiCheckout from './api/create-checkout-session.ts';
import pageCheckout from './src/pages/api/stripe/create-check-session.ts';
import apiPortal from './api/stripe/create-portal-session.js';
import pagePortal from './src/pages/api/stripe/create-portal-session.ts';
import { readFileSync } from 'node:fs';
const starter = {status:'complete',payment_status:'paid',mode:'payment',amount_total:49700,currency:'usd',metadata:{offer_slug:'wave-starter'}};
const member = {status:'complete',payment_status:'paid',mode:'subscription',customer:'cus_test',metadata:{product_slug:'ai-surfer-membership',tier:'bronze'}};
test('approved paid Wave Starter is eligible',()=>assert.equal(classifyCheckout(starter),'wave-starter'));
for(const [label,mut] of Object.entries({unpaid:{payment_status:'unpaid'}, pending:{status:'open'}, expired:{status:'expired'}, trial:{payment_status:'no_payment_required'}, wrongMode:{mode:'subscription'}, unexpectedProduct:{metadata:{offer_slug:'other'}}, missingMetadata:{metadata:null}})){
 test('Wave Starter rejects '+label,()=>assert.equal(classifyCheckout({...starter,...mut}),'ignore'));
}
for(const tier of ['bronze','wave','tsunami','enterprise']){
 test('recognized paid membership '+tier,()=>assert.equal(classifyCheckout({...member,metadata:{...member.metadata,tier}}),'membership'));
}
for(const [label,mut] of Object.entries({unpaid:{payment_status:'unpaid'}, wrongMode:{mode:'payment'}, noCustomer:{customer:null}, trial:{payment_status:'no_payment_required'}, unknownTier:{metadata:{...member.metadata,tier:'custom'}}, freeTier:{metadata:{...member.metadata,tier:'free'}}, absentStatus:{status:null}, noProduct:{metadata:{tier:'bronze'}}})){
 test('membership rejects '+label,()=>assert.equal(classifyCheckout({...member,...mut}),'ignore'));
}
test('arbitrary-price Pages request fails closed before creating Stripe session',async()=>{
 const original=globalThis.fetch;
 globalThis.fetch=()=>{throw Error('Unexpected network')};
 try{const r=await onRequestPost({request:new Request('https://example.test/api/checkout',{method:'POST',body:JSON.stringify({basePrice:0.01,tierName:'Tsunami',email:'test@example.invalid'})}),env:{STRIPE_SECRET_KEY:'fixture'}});
 assert.equal(r.status,410);assert.equal(r.headers.get('Cache-Control'),'no-store');
 assert.equal((await r.json()).pricingUrl,'https://aisurfer.surf/pricing');
 }finally{globalThis.fetch=original;}
});
function fakeRes(){
 const output={statusCode:0,headers:{},body:null};
 return {output,status(n){output.statusCode=n;return this;},setHeader(k,v){output.headers[k]=v;return this;},json(o){output.body=o;return this;}};
}
for(const [label,handler,status] of [['legacy checkout API',apiCheckout,410],['legacy page checkout',pageCheckout,410],['legacy portal API',apiPortal,503],['legacy page portal',pagePortal,503]]){
 test(label+' rejects supplied identity without Stripe',async()=>{const res=fakeRes();await handler({method:'POST',body:{userId:'another-user',customerId:'cus_other',priceId:'price_other'}},res);assert.equal(res.output.statusCode,status);assert.equal('url' in res.output.body,false);});
 test(label+' rejects GET',async()=>{const res=fakeRes();await handler({method:'GET'},res);assert.equal(res.output.statusCode,405);});
}
test('signature validation remains before checkout logic and both paid event paths use classifier',()=>{
 const s=readFileSync(new URL('./supabase/functions/membership-webhook/index.ts',import.meta.url),'utf8');
 assert.ok(s.indexOf('constructEventAsync(')<s.indexOf('const eligibility = classifyCheckout(session)'));
 assert.ok(s.includes('checkout.session.async_payment_succeeded'));assert.ok(s.includes('eligibility === "wave-starter"'));assert.ok(s.includes('eligibility === "membership"'));
});
test('Wave Starter refuses wrong amount and wrong currency',()=>{assert.equal(classifyCheckout({...starter,amount_total:1}),'ignore');assert.equal(classifyCheckout({...starter,currency:'eur'}),'ignore');});
test('membership checkout validates real subscription price via Stripe',()=>{const s=readFileSync(new URL('./supabase/functions/membership-webhook/index.ts',import.meta.url),'utf8');assert.match(s,/subscriptions\.retrieve\(session\.subscription\)/);assert.match(s,/price\.id === expected/);});
