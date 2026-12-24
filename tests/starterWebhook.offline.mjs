// The local SDK verifies synthetic signatures. No network or customer records.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import Stripe from 'stripe';
import {build} from 'esbuild';
import {runInNewContext} from 'node:vm';
import {paidStarter} from './starterFixture.ts';
const stripe=new Stripe('offline');
const secret='offline_fixture';
const built=await build({entryPoints:['supabase/functions/membership-webhook/index.ts'],bundle:true,platform:'node',format:'cjs',external:['npm:*','jsr:*'],write:false});
function setup(){
  const state={receipts:new Map(),crm:[],receipt:paidStarter('cs_live_unit'),failCrm:false};
  const admin={from(name){
    assert.equal(name,'payments');
    return {
      upsert(row,options){
        assert.equal(options.ignoreDuplicates,true);
        assert.equal(options.onConflict,'stripe_checkout_session_id');
        const id=row.stripe_checkout_session_id;
        const first=!state.receipts.has(id);
        if(first)state.receipts.set(id,row);
        return {select:async()=>({data:first?[row]:[],error:null})};
      },
      update(update){return {eq:async(key,id)=>{
        assert.equal(key,'stripe_checkout_session_id');
        Object.assign(state.receipts.get(id),update);return {error:null};
      }};}
    };
  }};
  const fetch=async (url,init)=>{
    const {pathname,hostname}=new URL(url);
    assert.equal(hostname,'api.hubapi.com');assert.ok(pathname.startsWith('/crm/v3/objects/'));assert.equal(init.redirect,'error');
    state.crm.push({pathname,payload:JSON.parse(init.body)});
    if(state.failCrm)return new Response(null,{status:503});
    return Response.json(pathname.endsWith('/search')?{results:[]}:{id:'stub_'+state.crm.length});
  };
  class LocalStripe {
    static createSubtleCryptoProvider(){return Stripe.createSubtleCryptoProvider();}
    webhooks=stripe.webhooks;
    checkout={sessions:{retrieve:async(id,options)=>{
      assert.equal(id,state.receipt.id);
      assert.equal(options.expand.join(','),'line_items,payment_intent.latest_charge');
      return state.receipt;
    }}};
  }
  const require=(name)=>{
    if(name.startsWith('npm:stripe@'))return LocalStripe;
    if(name.startsWith('npm:@supabase/'))return {createClient:()=>admin};
    if(name.startsWith('jsr:'))return {};
    throw Error(name);
  };
  const Deno={env:{get(key){return key==='STRIPE_WEBHOOK_SECRET'?secret:'offline';}},serve(fn){state.call=fn;}};
  runInNewContext(built.outputFiles[0].text,{require,Deno,Response,Request,fetch,console});
  state.send=async(type='checkout.session.completed',bad=false)=>{
    const payload=JSON.stringify({type,livemode:true,data:{object:paidStarter('cs_live_unit')}});
    const header=stripe.webhooks.generateTestHeaderString({payload,secret:bad?'untrusted':secret});
    return (await state.call(new Request('https://example.invalid/',{method:'POST',headers:{'Stripe-Signature':header},body:payload}))).status;
  };
  return state;
}
test('Invalid signature cannot record or forward a purchase', async()=>{
  const f=setup();assert.equal(await f.send(undefined,true),400);assert.equal(f.receipts.size,0);assert.equal(f.crm.length,0);
});
test('Signed event with a refunded latest charge is rejected',async()=>{
  const f=setup();f.receipt.payment_intent.latest_charge.refunded=true;
  assert.equal(await f.send(),409);assert.equal(f.receipts.size,0);assert.equal(f.crm.length,0);
});
test('Parallel deliveries and later retries create one paid record, one deal and one Wave Starter item',async()=>{
  const f=setup();
  assert.deepEqual(await Promise.all([f.send(),f.send('checkout.session.async_payment_succeeded')]),[200,200]);
  assert.equal(await f.send(),200);assert.equal(f.receipts.size,1);
  assert.equal(f.receipts.get('cs_live_unit').metadata.crm_sync_status,'synced');
  assert.equal(f.crm.filter(x=>x.pathname.endsWith('/deals')).length,1);
  const lines=f.crm.filter(x=>x.pathname.endsWith('/line_items'));
  assert.equal(lines.length,1);assert.equal(lines[0].payload.properties.hs_sku,'wave-starter');
  assert.equal(lines[0].payload.properties.price,'497');
});
test('CRM outage keeps one queued receipt for reconciliation',async()=>{
  const f=setup();f.failCrm=true;assert.equal(await f.send(),200);assert.equal(await f.send(),200);
  assert.equal(f.receipts.size,1);assert.equal(f.receipts.get('cs_live_unit').metadata.crm_sync_status,'queued');assert.equal(f.crm.length,1);
});
