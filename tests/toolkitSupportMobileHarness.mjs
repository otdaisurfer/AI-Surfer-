// Loopback-only mobile browser test of the actual client functions and API handlers.
// This small harness is NOT the React/Cloudflare UI, uses synthetic data only.
import {createServer} from 'node:http';
import {stripTypeScriptTypes} from 'node:module';
import {readFileSync} from 'node:fs';
import {recoveryFixture,ENV} from './toolkitSupportHttp.fixture.mjs';
import {handleToolkitSupportRedeem} from '../functions/api/toolkit-support-redeem.ts';
import {handleToolkitSession} from '../functions/api/toolkit-session.ts';
import {handleToolkitPdf} from '../functions/api/toolkit-pdf.ts';
import {resetToolkitPurchaseGuards} from '../functions/api/toolkitPurchase.ts';
let c=recoveryFixture();
const client=stripTypeScriptTypes(readFileSync(new URL('../src/pages/toolkit/toolkitBuyerClient.ts',import.meta.url),'utf8'),{mode:'strip'});
const html=`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Isolated synthetic buyer harness</title>
<style>*{box-sizing:border-box}body{font:16px system-ui;margin:16px;max-width:32rem}input,button{font:inherit;display:block;width:100%;min-height:44px;margin:12px 0;padding:10px}pre{overflow-wrap:anywhere;white-space:pre-wrap}</style>
<h1>Private Toolkit test</h1><p>Loopback · synthetic test only</p>
<label for="code">Support recovery code</label><input id="code" autocomplete="off" maxlength="32">
<button id="check">Check access</button><button id="redeem">Restore purchase</button><button id="download">Download test file</button><button id="switch">Switch test buyer</button><button id="logout">Sign out test buyer</button><p id="result" role="status">Waiting</p>
<script type="module">
import {checkToolkit,redeemToolkitSupportCase,downloadToolkit} from '/client.js';
let session={access_token:'a',user:{id:'a'}};
const getSession=async()=>session, result=document.querySelector('#result');
const code=document.querySelector('#code');
document.querySelector('#check').onclick=async()=>result.textContent=await checkToolkit(getSession);
document.querySelector('#redeem').onclick=async()=>{result.textContent=await redeemToolkitSupportCase(getSession,code.value);code.value='';};
document.querySelector('#download').onclick=async()=>{const r=await downloadToolkit(getSession,'bundle');result.textContent=r.status+(r.blob?' '+await r.blob.text():'');};
document.querySelector('#switch').onclick=()=>{session={access_token:'same',user:{id:'b'}};result.textContent='switched';};
document.querySelector('#logout').onclick=()=>{session=null;result.textContent='signed out';};
window.raceTest=async()=>{session={access_token:'a',user:{id:'a'}};return await redeemToolkitSupportCase(getSession,'aabbccddeeff00112233445566778899',async(...args)=>{const r=await fetch(...args);session={access_token:'same',user:{id:'b'}};return r;});};
window.harnessReady=true;
</script></html>`;
async function serve(req,res){
 const url=new URL(req.url,'http://127.0.0.1:'+server.address().port);
 if(url.pathname==='/'){res.setHeader('Content-Type','text/html');res.end(html);return}
 if(url.pathname==='/client.js'){res.setHeader('Content-Type','text/javascript');res.end(client);return}
 if(url.pathname==='/reset'&&req.method==='POST'){c.db.close();c=recoveryFixture();resetToolkitPurchaseGuards();res.end('ok');return}
 let reqBytes=Buffer.concat(await Array.fromAsync(req));
 const request=new Request(url,{method:req.method,headers:req.headers,body:['GET','HEAD'].includes(req.method)?undefined:reqBytes});
 let r;
 if(url.pathname==='/api/toolkit-support-redeem')r=await handleToolkitSupportRedeem(request,ENV,{providers:c.providers,fetchDb:(...args)=>c.rpc(...args)});
 else if(url.pathname==='/api/toolkit-session')r=await handleToolkitSession(request,ENV,c.deps);
 else if(url.pathname==='/api/toolkit-pdf')r=await handleToolkitPdf(request,ENV,c.deps);
 else r=new Response(null,{status:404});
 res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));
}
const server=createServer((req,res)=>{serve(req,res).catch(()=>{res.writeHead(500);res.end('Fixture error')})});
server.listen(0,'127.0.0.1',()=>console.log(server.address().port));
