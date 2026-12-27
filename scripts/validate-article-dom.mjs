import {JSDOM} from 'jsdom';
import {staticCopy,englishDisplay} from '../public/languages/static-copy.js';
import {frenchArticles} from '../public/languages/french-articles.js';
import {localizedArticles} from '../public/languages/localized-articles.js';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const base=fileURLToPath(new URL('../public/blog/',import.meta.url));
const files=fs.readdirSync(base,{recursive:true}).filter(p=>p.endsWith('index.html')).sort();
let num=0;const misses=new Map(),seen=new Set();
for(const file of files) {
  const url='https://aisurfer.surf/blog/'+file.replace(/index.html$/,'')+'?utm_source=ci&lang=en#test';
  const dom=new JSDOM(fs.readFileSync(path.join(base,file),'utf8'),{url,runScripts:'outside-only'});
  const win=dom.window,document=win.document;
  for(const k of ['document','location','history','localStorage','NodeFilter','HTMLSelectElement','window']) Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:k==='window'?win:win[k]});
  const textNodes=[];const walker=document.createTreeWalker(document.body,win.NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
    const node=walker.currentNode,parent=node.parentElement;
    if(!parent||parent.closest('script, style, select, #list, #series, #title, #number, #edition, #wave'))continue;
    const val=node.nodeValue.trim().replace(/\s+/g,' ');
    if(!val)continue;
    if(Object.hasOwn(localizedArticles,val))seen.add(val);
    if(!Object.hasOwn(staticCopy,val)&&!Object.hasOwn(localizedArticles,val)&&!Object.hasOwn(frenchArticles,val))misses.set(val,(misses.get(val)||0)+1);
    textNodes.push({val,node,original:node.nodeValue});
  }
  const links=()=>[...document.querySelectorAll('[href],video,source,iframe,img,[data-funnel-cta]')].map(e=>[e.tagName,e.getAttribute('href'),e.getAttribute('src'),e.getAttribute('poster'),e.getAttribute('onclick'),e.getAttribute('data-funnel-cta')]);
  const before=links();
  await import('../public/languages/static-language.js?case='+num);
  const picker=document.querySelector('select[aria-label]');
  assert.ok(picker,file);
  for(const lang of ['fr','es','pt-BR','de','en']){
    picker.value=lang;picker.dispatchEvent(new win.Event('change'));
    for(const {val,node,original} of textNodes){
      const expected=lang==='en'?englishDisplay[val]??val.replaceAll('AEO Wave Audit','AI Surfer Wave Audit'):staticCopy[val]?.[lang]??(lang==='fr'?frenchArticles[val]:localizedArticles[val]?.[lang])??val.replaceAll('AEO Wave Audit','AI Surfer Wave Audit');
      if(Object.hasOwn(staticCopy,val)||Object.hasOwn(localizedArticles,val)||Object.hasOwn(frenchArticles,val))assert.equal(node.nodeValue,original.replace(original.trim(),()=>expected),file+':'+lang+':'+val);
    }
    assert.deepEqual(links(),before);
    assert.equal(win.location.search.includes('utm_source=ci'),true);
    assert.equal(win.location.hash,'#test');
    assert.equal(new URL(win.location.href).searchParams.get('lang'),lang);
    num++;
  }
  dom.window.close();
}
console.log('Actual article JSDOM locale/page combinations passed:',num,'; article dictionary keys used:',seen.size);
console.log('UNMATCHED: '+JSON.stringify([...misses],null,2));

assert.equal(files.length,9);
assert.equal(num,45);
assert.equal(seen.size,Object.keys(localizedArticles).length);
const allowedUntranslated = new Set(['🌊 Ocean Tide Drop AI SURFER','Ocean Tide Drop AI SURFER','·',':','.']);
for (const unmatched of misses.keys()) assert.ok(allowedUntranslated.has(unmatched), 'Untranslated article text: '+unmatched);
