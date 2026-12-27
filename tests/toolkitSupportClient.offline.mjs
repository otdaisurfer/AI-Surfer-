import test from 'node:test';
import assert from 'node:assert/strict';
import {redeemToolkitSupportCase,checkToolkit,downloadToolkit} from '../src/pages/toolkit/toolkitBuyerClient.ts';
import {handleToolkitSupportRedeem} from '../functions/api/toolkit-support-redeem.ts';
import {handleToolkitSession} from '../functions/api/toolkit-session.ts';
import {handleToolkitPdf} from '../functions/api/toolkit-pdf.ts';
import {resetToolkitPurchaseGuards} from '../functions/api/toolkitPurchase.ts';
import {recoveryFixture,CASE,ENV,PDF,BASE} from './toolkitSupportHttp.fixture.mjs';
const session={access_token:'a',user:{id:'buyer-a'}};
const get=async()=>session;
const fail=()=>{throw Error('network forbidden')};
globalThis.fetch=fail;
test('no auth or invalid code, no network',async()=>{
 assert.equal(await redeemToolkitSupportCase(async()=>null,CASE,fail),'signin');
 assert.equal(await redeemToolkitSupportCase(get,'cs_live_demo',fail),'recovery');
});
test('exact same-origin POST body contains only opaque code; no receipt or credentials in URL',async()=>{
 assert.equal(await redeemToolkitSupportCase(get,CASE,async(url,o)=>{
  assert.equal(url,'/api/toolkit-support-redeem');assert.equal(o.method,'POST');assert.deepEqual(JSON.parse(o.body),{caseId:CASE});
  assert.equal(o.credentials,'same-origin');assert.equal(o.cache,'no-store');assert.equal(o.redirect,'error');
  assert.equal(o.referrerPolicy,'no-referrer');assert.equal(o.headers.Authorization,'Bearer a');return Response.json({verified:true});
 }),'ready');
});
test('rendering state fails closed on invalid success body or provider outage',async()=>{
 assert.equal(await redeemToolkitSupportCase(get,CASE,async()=>Response.json({verified:'true'})),'unavailable');
 assert.equal(await redeemToolkitSupportCase(get,CASE,fail),'unavailable');
 for(const [status,result] of [[400,'recovery'],[401,'signin'],[403,'recovery'],[503,'unavailable']])
 assert.equal(await redeemToolkitSupportCase(get,CASE,async()=>Response.json({verified:false},{status})),result);
});
test('session switch after response suppresses ready status',async()=>{
 let n=0;assert.equal(await redeemToolkitSupportCase(async()=>++n===1?session:{access_token:'same',user:{id:'buyer-b'}},CASE,async()=>Response.json({verified:true})),'changed');
});
test('actual client -> actual HTTP handlers -> SQLite entitlement and exact synthetic bytes',async()=>{
 resetToolkitPurchaseGuards();const c=recoveryFixture();const request=async(path,opts)=>{
  const headers={...opts.headers,Origin:BASE};const r=new Request(BASE+path,{method:opts.method,headers,body:opts.body});
  if(path==='/api/toolkit-support-redeem') return handleToolkitSupportRedeem(r,ENV,{providers:c.providers,fetchDb:(...args)=>c.rpc(...args)});
  if(path==='/api/toolkit-session') return handleToolkitSession(r,ENV,c.deps);
  if(path.startsWith('/api/toolkit-pdf?')) return handleToolkitPdf(r,ENV,c.deps);
  throw Error('Unexpected route');
 };
 assert.equal(await checkToolkit(get,false,request),'recovery');
 assert.equal((await downloadToolkit(get,'bundle',request)).status,'recovery');
 assert.equal(await redeemToolkitSupportCase(get,CASE,request),'ready');
 assert.equal(await checkToolkit(get,false,request),'ready');
 const download=await downloadToolkit(get,'bundle',request);assert.equal(download.status,'ready');
 assert.deepEqual(Buffer.from(await download.blob.arrayBuffer()),PDF);
 assert.equal(c.count(),1);
 const other=async()=>({access_token:'same',user:{id:'buyer-b'}});
 assert.equal(await redeemToolkitSupportCase(other,CASE,request),'recovery');
 assert.equal((await downloadToolkit(other,'bundle',request)).status,'recovery');
});
