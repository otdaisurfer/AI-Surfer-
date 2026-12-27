import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createToolkitEntitlementStore} from '../functions/api/toolkitEntitlementStore.ts';
const env={SUPABASE_URL:'https://mkgnyarwiscttobnytin.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'offline'};
const row={sessionId:'cs_live_fictional_race',paymentIntentId:'pi_fictional_race',subject:'10000000-0000-4000-8000-000000000001',revoked:false};
const confirmed={stripe_session_id:row.sessionId,stripe_payment_intent_id:row.paymentIntentId,buyer_subject:row.subject,revoked_at:null};
for (const [name,patch,ok] of [['identical',{},true],['other account',{buyer_subject:'10000000-0000-4000-8000-000000000002'},false],['other receipt',{stripe_session_id:'cs_live_different'},false],['revoked',{revoked_at:'2026-01-01T00:00:00Z'},false],['different intent',{stripe_payment_intent_id:'pi_other'},false]]) {
  test('23505 readback for '+name,async()=>{
    const calls=[];
    const store=createToolkitEntitlementStore(env,async(url,options)=>{
      calls.push(options.method||'GET');
      if(options.method==='POST') return Response.json({code:'23505'},{status:409});
      return Response.json([{...confirmed,...patch}]);
    });
    assert.equal(await store.claim(row),ok);
    assert.deepEqual(calls,['POST','GET']);
  });
}
