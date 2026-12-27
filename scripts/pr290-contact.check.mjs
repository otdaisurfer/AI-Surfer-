// Runs with node --test scripts/pr290-contact.check.mjs on Node 24+.
// Deterministic offline DOM/event harness; not a substitute for browser/Android QA.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { sendFunnelCtaClick } from '../src/lib/ga4.ts';

const code = fs.readFileSync(new URL('../public/lead-tracking.js', import.meta.url), 'utf8');
const whatsapp = 'https://wa.me/18438704590';
const scripts = new Map();
function harness({path='/contact', origin='https://aisurfer.surf', root=true, ready=true, consent='granted', privacy={}, anchors=[], existingWrap=false, domReady='complete', noGtag=false}={}) {
  const listeners = new Map();
  const calls=[];
  const inserted=[];
  const elements = new Map();
  const navigation={prevented:false};
  const make=(tag='a', attrs={})=>{
    const element={tag, attrs, children:[], textContent:'', id:'', className:'',
      setAttribute(k,v){this.attrs[k]=v},
      getAttribute(k){return this.attrs[k] ?? null},
      appendChild(child){this.children.push(child)},
      closest(sel){return sel==='a[href]'?this:null},
      insertAdjacentElement(pos,el){inserted.push({pos,el})}
    };
    Object.defineProperty(element,'href',{get(){return this.attrs.href},set(v){this.attrs.href=v}});
    return element;
  };
  const main=make('main');
  const document={readyState:domReady,head:{appendChild(el){elements.set(el.id, el)}},body:{},
    getElementById(id){return id==='root'&&root?{}:elements.get(id)||null},
    addEventListener(event,fn){if(!listeners.has(event))listeners.set(event,[]);listeners.get(event).push(fn)},
    createElement:make,
    querySelectorAll(sel){assert.equal(sel,'a[href]');return anchors.map(href=>make('a',{href}))},
    querySelector(sel){return sel==='main'?main:sel==='.ai-surfer-whatsapp-end'&&existingWrap?{}:null}
  };
  const dataLayer=consent===null?[]:[['consent','update',{analytics_storage:consent}]];
  const window={location:{pathname:path,origin,href:origin+path+'?email=private@example.invalid#token'},navigator:privacy,dataLayer,
    __aiSurferContactTrackingReady:ready,
    gtag:noGtag?undefined:(...args)=>calls.push(JSON.parse(JSON.stringify(args)))};
  const context=vm.createContext({window,document,URL});
  const load=()=>vm.runInContext(code,context);
  load();
  function click(href,opts={}) {
    let link=make('a',{href});
    let target=opts.nested?{closest(){return link}}:link;
    if(opts.nonlink)target={closest(){return null}};
    const event={target,isTrusted:true,defaultPrevented:false,button:0,preventDefault(){navigation.prevented=true},...opts};
    for(const fn of listeners.get('click')||[])fn(event);
  }
  return {window,document,calls,click,load,inserted,elements,listeners,navigation,fireReady(){for(const fn of listeners.get('DOMContentLoaded')||[])fn()}};
}
const contact=(method,page='/contact')=>['event','contact_click',{method,page_path:page,page_location:'https://aisurfer.surf'+page,page_referrer:'',transport_type:'beacon',send_to:'G-GVHNNP6Q6C'}];
test('business WhatsApp sends only one bounded contact-click event; nested click works',()=>{const h=harness();h.click(whatsapp+'?text=private%20message',{nested:true});assert.deepEqual(h.calls,[contact('whatsapp')]);assert.equal(h.navigation.prevented,false);});
test('business email recipients and query/body never appear in event',()=>{const h=harness();h.click('mailto:oceantidedropservice@gmail.com?subject=Sensitive&body=private@example.invalid');assert.deepEqual(h.calls,[contact('email')]);});
test('business phone normalizes domestic and international forms',()=>{const h=harness();h.click('tel:8438704590');h.click('tel:+1 (843) 870-4590');assert.deepEqual(h.calls,[contact('phone'),contact('phone')]);});
test('duplicate script loading retains one click listener',()=>{const h=harness();h.load();h.click(whatsapp);assert.equal(h.listeners.get('click').length,1);assert.equal(h.calls.length,1)});
test('clicks never submit lead or checkout',()=>{const h=harness();h.click(whatsapp);h.click('mailto:oceantidedropservice@gmail.com');h.click('tel:8438704590');assert.deepEqual(h.calls.map(x=>x[1]),['contact_click','contact_click','contact_click'])});
for(const [name,opts] of [
  ['release interlock false',{ready:false}],['release interlock missing',{ready:undefined}],['consent absent',{consent:null}],
  ['consent denied',{consent:'denied'}],['consent unknown',{consent:'unknown'}],
  ['GPC',{privacy:{globalPrivacyControl:true}}],['DNT',{privacy:{doNotTrack:'1'}}],
  ['preview origin',{origin:'https://5684a089.aisurferotd.pages.dev'}],['missing gtag',{noGtag:true}],
  ['protected buyer route',{path:'/audit/report/receipt-private'}],['toolkit download',{path:'/toolkit-download'}],
  ['login',{path:'/login'}],['unrecognized route',{path:'/unknown-user@example.invalid'}]
])test(name+' suppresses contact telemetry',()=>{const h=harness(opts);if(name==='release interlock missing')delete h.window.__aiSurferContactTrackingReady;h.click(whatsapp);assert.equal(h.calls.length,0)});
test('default grant alone is not explicit consent',()=>{const h=harness({consent:null});h.window.dataLayer.push(['consent','default',{analytics_storage:'granted'}]);h.click(whatsapp);assert.equal(h.calls.length,0)});
test('grant, revocation and regrant respected at click time',()=>{const h=harness({consent:null});h.click(whatsapp);h.window.dataLayer.push(['consent','update',{analytics_storage:'granted'}]);h.click(whatsapp);h.window.dataLayer.push(['consent','update',{analytics_storage:'denied'}]);h.click(whatsapp);h.window.dataLayer.push(['consent','update',{analytics_storage:'granted'}]);h.click(whatsapp);assert.equal(h.calls.length,2)});
test('consent commands may be array-like gtag arguments',()=>{const h=harness({consent:null});function gtag(){h.window.dataLayer.push(arguments)}gtag('consent','update',{analytics_storage:'granted'});h.click(whatsapp);assert.deepEqual(h.calls,[contact('whatsapp')]);});
for(const href of ['tel:5550123','mailto:?subject=test','mailto:other@example.invalid','https://wa.me/11111111111','https://wa.me/?text=test','https://chat.whatsapp.com/invite','https://wa.me.evil.invalid/18438704590','http://wa.me/18438704590','https://wa.me:8443/18438704590','whatsapp://send?phone=18438704590','https://buy.stripe.com/test','https://calendly.com/example','/wave-check'])test('does not count unrelated link: '+href,()=>{const h=harness();h.click(href);assert.equal(h.calls.length,0)});
for(const [name,opts] of [['cancelled',{defaultPrevented:true}],['synthetic',{isTrusted:false}],['right click',{button:2}],['nonlink',{nonlink:true}]]) test(name+' is ignored',()=>{const h=harness();h.click(whatsapp,opts);assert.equal(h.calls.length,0)});
test('analytics exception does not interfere with navigation',()=>{const h=harness();h.window.gtag=()=>{throw Error('mock blocked')};assert.doesNotThrow(()=>h.click(whatsapp));assert.equal(h.navigation.prevented,false)});
test('static blog creates exactly one normal-flow business link even without analytics consent',()=>{const h=harness({path:'/blog/',root:false,consent:null});h.load();assert.equal(h.inserted.length,1);const {pos,el}=h.inserted[0];assert.equal(pos,'afterend');assert.equal(el.children[0].href,whatsapp);assert.equal(el.children[0].target,'_blank');assert.equal(el.children[0].rel,'noopener noreferrer');assert.match(h.elements.get('ai-surfer-whatsapp-style').textContent,/min-height:44px/);assert.match(h.elements.get('ai-surfer-whatsapp-style').textContent,/max-width:100%/);assert.doesNotMatch(h.elements.get('ai-surfer-whatsapp-style').textContent,/position\s*:\s*(fixed|absolute)/);});
test('episode fallback does not depend on phone link',()=>{const h=harness({path:'/episodes/wave-check/',root:false});assert.equal(h.inserted.length,1);h.click(whatsapp);assert.deepEqual(h.calls,[contact('whatsapp','/episodes/wave-check')])});
test('existing canonical static button avoids duplication',()=>{const h=harness({path:'/blog/our-story',root:false,anchors:[whatsapp]});assert.equal(h.inserted.length,0)});
test('existing wrapper avoids duplication',()=>{const h=harness({path:'/blog',root:false,existingWrap:true});assert.equal(h.inserted.length,0)});
test('static DOM still loading initializes after DOMContentLoaded',()=>{const h=harness({path:'/blog',root:false,domReady:'loading'});assert.equal(h.inserted.length,0);h.fireReady();assert.equal(h.inserted.length,1);});
test('React root is never mutated',()=>{const h=harness();assert.equal(h.inserted.length,0)});
test('unknown and private pages do not gain static CTA',()=>{for(const path of ['/404','/members','/audit/success','/toolkit-access','/reset-password'])assert.equal(harness({root:false,path}).inserted.length,0)});
test('actual HTML snapshots include tracking script and editorial main; 404 is excluded',()=>{for(const path of ['public/blog/index.html','public/episodes/wave-check/index.html','public/404.html']){const html=fs.readFileSync(new URL('../'+path,import.meta.url),'utf8');assert.match(html,/<script defer src="\/lead-tracking\.js"><\/script>/);assert.match(html,/<main\b/)}});
test('native React link has confirmed canonical destination & protected new-tab navigation',()=>{const s=fs.readFileSync(new URL('../src/components/WhatsAppContactLink.tsx',import.meta.url),'utf8');assert.match(s,/const WHATSAPP_URL = "https:\/\/wa\.me\/18438704590";/);assert.match(s,/href=\{WHATSAPP_URL\}/);assert.match(s,/rel="noopener noreferrer"/);assert.match(s,/target="_blank"/);});
test('native React placements omit navbar and duplicate contact footer',()=>{const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');for(const p of ['src/pages/contact/Contact.tsx','src/pages/support/Support.tsx','src/pages/home/SitesLanding.tsx','src/components/PublicDiscoverFooter.tsx'])assert.equal((read(p).match(/<WhatsAppContactLink\s*\/>/g)||[]).length,1);assert.match(read('src/components/PublicDiscoverFooter.tsx'),/pathname !== "\/contact"/);assert.ok(read('src/pages/home/SitesLanding.tsx').indexOf('<WhatsAppContactLink />')>read('src/pages/home/SitesLanding.tsx').indexOf('<footer>'));});
test('actual Contact form still emits generate_lead only after saved.ok',()=>{const s=fs.readFileSync(new URL('../src/pages/contact/Contact.tsx',import.meta.url),'utf8');assert.match(s,/if \(saved\.ok\) \{\s*sendGaEvent\("generate_lead"/);assert.equal((s.match(/sendGaEvent\("generate_lead"/g)||[]).length,1)});
class FakeElement {
  closest(sel){return sel==='[data-funnel-cta]'?this.cta:sel==='a[href]'?this.anchor:null}
  getAttribute(name){return name==='data-funnel-cta'?'example':null}
  textContent='Example';
}
class FakeAnchor extends FakeElement {
  constructor(href){super();this.href=href;const url=new URL(href,'https://aisurfer.surf');this.protocol=url.protocol;this.hostname=url.hostname;this.cta=this;this.anchor=this;}
}
globalThis.Element=FakeElement;globalThis.HTMLAnchorElement=FakeAnchor;
for(const href of ['tel:8438704590','mailto:example@example.invalid?subject=private',whatsapp+'?text=private','https://api.whatsapp.com/send?phone=123','whatsapp://send?text=private','sms:123'])test('actual GA4 helper does not emit generic CTA for '+href,()=>{const calls=[];globalThis.window={gtag:(...args)=>calls.push(args)};const anchor=new FakeAnchor(href);const span=new FakeElement();span.cta=span;span.anchor=anchor;sendFunnelCtaClick(anchor);sendFunnelCtaClick(span);assert.equal(calls.length,0)});
test('actual GA4 helper preserves normal funnel event',()=>{const calls=[];globalThis.window={gtag:(...args)=>calls.push(args)};sendFunnelCtaClick(new FakeAnchor('https://aisurfer.surf/wave-check'));assert.equal(calls.length,1);assert.equal(calls[0][1],'funnel_cta_click')});
