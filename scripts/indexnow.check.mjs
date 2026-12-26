import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {BASE,validatePublicUrl,makePayload,sitemapSet,verifyHtml,submitChanged,parseArgs,previewChanged} from './indexnow.mjs';
const key='test1234';
const one=BASE+'/episodes/ai-visibility/';
const html='<html><head><link rel="canonical" href="'+one+'"></head></html>';
const htmlHeaders=new Headers({'content-type':'text/html; charset=UTF-8'});
test('only precise HTTPS origin and public route shape',()=>{
  for(const path of ['/members','/members/dashboard','/toolkit-access','/toolkit-download','/audit/checkout','/api/x','/auth','/foo.pdf','/foo?x=1','/foo#fragment','/%6dembers','/dashboard/']) {
    assert.throws(()=>validatePublicUrl(BASE+path));
  }
  for(const input of ['https://www.aisurfer.surf/','http://aisurfer.surf/','https://aisurfer.surf.evil.test/','https://a@aisurfer.surf/','https://aisurfer.surf']) {
    assert.throws(()=>validatePublicUrl(input));
  }
  assert.equal(validatePublicUrl(one),one);
});
test('CLI defaults to preview and rejects ambiguous or unknown flags',()=>{
  assert.deepEqual(parseArgs([one]),{submit:false,urls:[one]});
  assert.deepEqual(parseArgs(['--dry-run',one]),{submit:false,urls:[one]});
  assert.deepEqual(parseArgs(['--submit',one]),{submit:true,urls:[one]});
  for (const flags of [['--dry-run','--submit'],['--submit','--dry-run'],
    ['--submit','--submit'],['--submitt'],['--submit','--dryrun']]) {
    assert.throws(()=>parseArgs([...flags,one]),/mode flag/);
  }
});
test('empty query and fragment delimiters are rejected',()=>{
  for (const suffix of ['?','#','?#']) assert.throws(()=>validatePublicUrl(one+suffix));
});
test('offline preview accepts only listed public URLs and removes duplicates',()=>{
  const xml='<urlset><url><loc>'+one+'</loc></url><url><loc>'+BASE+'/members</loc></url></urlset>';
  assert.deepEqual(previewChanged([one,one],xml).urls,[one]);
  assert.throws(()=>previewChanged([one,BASE+'/unlisted'],xml),/local sitemap/);
  assert.throws(()=>previewChanged([BASE+'/members'],xml));
  assert.throws(()=>previewChanged([],xml));
});
test('strict explicit batch deduplicates',()=>{
  assert.deepEqual(makePayload(key,[one,one]).urlList,[one]);
  assert.throws(()=>makePayload(key,[]));
  assert.throws(()=>makePayload('x',[one]));
});
test('sitemap parse and canonical / noindex gates',()=>{
  assert.ok(sitemapSet('<urlset><url><loc>'+one+'</loc></url></urlset>').has(one));
  verifyHtml(html,htmlHeaders,one);
  assert.throws(()=>verifyHtml('<meta name="robots" content="noindex">'+html,htmlHeaders,one));
  assert.throws(()=>verifyHtml(html,new Headers({'content-type':'text/html','x-robots-tag':'bingbot: noindex'}),one));
  assert.throws(()=>verifyHtml(html,htmlHeaders,BASE+'/another-page/'));
});
test('dry run calls no network',async()=>{
  const out=await submitChanged({key,urls:[one],fetcher:()=>{throw Error('Unexpected network')}});
  assert.match(out.status,/DRY RUN/);
});
function mockFetch({page=html,sitemap='<urlset><url><loc>'+one+'</loc></url></urlset>',keyBody=key,status=200}={}){
  let posts=0;
  return {posts:()=>posts,fetcher:async(url,options)=>{
    if(url===BASE+'/'+key+'.txt') return new Response(keyBody,{headers:{'content-type':'text/plain'}});
    if(url===BASE+'/sitemap.xml') return new Response(sitemap);
    if(url===one) return new Response(page,{headers:htmlHeaders});
    assert.equal(url,'https://api.indexnow.org/indexnow');
    assert.equal(options.method,'POST');posts++;
    assert.deepEqual(JSON.parse(options.body).urlList,[one]);
    return new Response('',{status});
  }};
}
test('verified live key, sitemap and canonical lead to one simulated successful POST',async()=>{
  const m=mockFetch();
  const res=await submitChanged({key,urls:[one,one],submit:true,fetcher:m.fetcher});
  assert.equal(res.httpStatus,200);assert.equal(m.posts(),1);
});
test('key pending is distinct from indexed',async()=>{
  const m=mockFetch({status:202});
  const res=await submitChanged({key,urls:[one],submit:true,fetcher:m.fetcher});
  assert.match(res.status,/key validation pending/);
});
test('key mismatch, non-sitemap and noindex fail closed before POST',async()=>{
  for(const override of [{keyBody:'wrong'},{sitemap:'<urlset></urlset>'},{page:'<meta name="robots" content="noindex">'+html}]){
    const m=mockFetch(override);
    await assert.rejects(()=>submitChanged({key,urls:[one],submit:true,fetcher:m.fetcher}));
    assert.equal(m.posts(),0);
  }
});
test('429 failure is not automatically retried',async()=>{
  const m=mockFetch({status:429});
  await assert.rejects(()=>submitChanged({key,urls:[one],submit:true,fetcher:m.fetcher}),/429/);
  assert.equal(m.posts(),1);
});

test('built IndexNow key matches the source exactly and is not in the sitemap', async()=>{
  const file = 'fe94681323be4672acd5deedb48fbb62.txt';
  const source = await readFile(new URL('../public/'+file, import.meta.url));
  const built = await readFile(new URL('../dist/'+file, import.meta.url));
  assert.equal(source.toString('utf8'), file.slice(0,-4));
  assert.deepEqual(built, source);
  const sitemap = await readFile(new URL('../dist/sitemap.xml', import.meta.url), 'utf8');
  assert.ok(!sitemapSet(sitemap).has(BASE+'/'+file));
  const headers=await readFile(new URL('../dist/_headers', import.meta.url), 'utf8');
  assert.ok(headers.includes('/'+file+'\n  Content-Type: text/plain; charset=utf-8\n  X-Robots-Tag: noindex'));
});
