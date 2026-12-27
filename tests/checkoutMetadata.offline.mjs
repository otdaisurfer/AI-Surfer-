// Test the real head renderer against the source template, with no browser, tracking or network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { applyPageHead, publicPages, privatePages } from '../scripts/build-page-metadata.mjs';
import { homepageEntityHead } from '../src/pages/home/homepageSchema.ts';
import { homepageFaqHead, homepageFaqs } from '../src/pages/home/homepageFaq.ts';
import { getServiceOffer } from '../src/pages/members/serviceOffers.ts';

const read = path => readFileSync(path, 'utf8');
const template = read('index.html');
const sitemap = read('public/sitemap.xml');
const site = 'https://aisurfer.surf';
const org = site + '/#organization';
const blocks = html => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  .map(match => JSON.parse(match[1]));
function head(slug) {
  const [label, description, title] = privatePages[slug] ?? publicPages[slug];
  return applyPageHead(template, slug, label, description,
    privatePages[slug] ? 'noindex, nofollow' : undefined, title);
}

for (const slug of ['toolkit-access', 'toolkit-download']) {
  test(slug + ' requires verification and keeps private files out of search and sharing metadata', () => {
    const page = head(slug);
    assert.ok(page.includes('<meta name="robots" content="noindex, nofollow"'));
    assert.ok(page.includes('href="' + site + '/' + slug + '"'));
    assert.equal(sitemap.includes(site + '/' + slug), false);
    assert.equal(page.match(/Verify your purchase to access the 28-page Toolkit/g)?.length, 3);
    assert.doesNotMatch(page, /20-page|notion\.site|app\.notion\.com|buy\.stripe\.com|connect\.facebook\.net|fbevents\.js/i);
  });
}

for (const slug of ['pricing', 'services']) {
  test(slug + ' keeps free and paid service schema consistent with the checkout catalog', () => {
    const html = head(slug);
    const catalog = blocks(html).find(x => x['@type'] === 'OfferCatalog');
    const entries = catalog.itemListElement;
    assert.equal(entries.find(e => e.name === 'Free AI Wave Check').price, '0');
    const products = slug === 'pricing' ? ['aeo-wave-audit'] : ['aeo-wave-audit', 'ai-lead-leak-finder'];
    for (const id of products) {
      const product = getServiceOffer(id);
      const matches = entries.filter(x => x.name === product.name);
      assert.equal(matches.length, 1);
      const [service] = matches;
      assert.equal(service['@type'], 'Service');
      assert.equal(service.provider['@id'], org);
      assert.equal(service.offers.priceCurrency, 'USD');
      assert.equal(service.offers.price, String(product.price));
      assert.ok(service.areaServed.some(a => a.name === 'Charleston' && a.containedInPlace?.name === 'South Carolina'));
      assert.ok(service.areaServed.some(a => a.name === 'United States'));
    }
    assert.match(html, /\$97 AI Surfer Wave Audit/);
    assert.doesNotMatch(html, /20-page|VITE_META_PIXEL_ID|fbevents\.js/);
  });
}

test('homepage entity, organization and FAQ answers remain consistent after the checkout update', () => {
  const [website, page] = blocks(homepageEntityHead());
  assert.equal(website.publisher['@id'], org);
  assert.equal(page.isPartOf['@id'], website['@id']);
  assert.equal(page.about['@id'], org);
  assert.ok(template.includes('<title>' + page.name + '</title>'));
  assert.ok(template.includes('<meta name="description" content="' + page.description + '"'));
  const [faq] = blocks(homepageFaqHead());
  assert.deepEqual(faq.mainEntity.map(q => q.acceptedAnswer.text), homepageFaqs.map(q => q.answer));
  assert.ok(homepageFaqs.some(q => q.answer.includes('AI Surfer Wave Audit is a one-time $97')));
  for (const item of homepageFaqs) {
    const count = item.answer.trim().split(/\s+/).length;
    assert.ok(count >= 40 && count <= 60);
    for (const link of item.links ?? []) assert.ok(sitemap.includes(site + link.href + '</loc>'));
  }
});

test('new discovery links and pricing preserve the original offer actions and recovery order', () => {
  const pricing = read('src/pages/pricing/Pricing.tsx');
  assert.match(pricing, /analyticsOffer: "AEO Wave Audit"/);
  assert.ok(pricing.includes(getServiceOffer('aeo-wave-audit').checkoutUrl));
  assert.ok(pricing.indexOf('<PurchaseHelpLink') >= 0 && pricing.indexOf('<PurchaseHelpLink') < pricing.indexOf('id="packages"'));
  assert.match(head('toolkit'), /28-page/);
  assert.match(read('public/llms.txt'), /Free Lead Leak Check/);
  assert.equal(blocks(head('about')).find(x => x['@type'] === 'AboutPage').about['@id'], org);
  for (const file of ['src/pages/pricing/Pricing.tsx', 'src/pages/members/MembersPricing.tsx',
    'src/pages/home/SitesLanding.tsx', 'src/pages/about/About.tsx']) {
    for (const guide of ['what-does-an-aeo-audit-include-and-cost', 'charleston-small-business-chatgpt-google-ai-overviews']) {
      assert.ok(read(file).includes('/blog/' + guide + '/'), file);
    }
  }
});

test('prerender keeps both discovery metadata and the preview analytics guard', () => {
  const code = read('scripts/prerender-public-pages.mjs');
  assert.match(code, /homepageEntityHead\(\)/);
  assert.match(code, /homepageFaqHead\(\)/);
  assert.match(code, /await guardPreviewAnalytics\("dist"\)/);
  assert.match(template, /protectAnalytics\(document\.referrer\)/);
  assert.match(template, /ga-disable-G-GVHNNP6Q6C/);
  assert.doesNotMatch(template, /fbevents\.js|connect\.facebook\.net|VITE_META_PIXEL_ID|fbq\s*\(/i);
});

test('About and the public AI guide agree with the service ladder and omit the retired membership pitch', () => {
  for (const file of ['src/pages/about/About.tsx', 'public/llms.txt']) {
    const text = read(file);
    for (const price of ['$0', '$97', '$197', '$497', '$1,997', '$3,997']) {
      assert.ok(text.includes(price), file + ' ' + price);
    }
    assert.doesNotMatch(text, /\$17\s*\/\s*mo/i);
  }
});
