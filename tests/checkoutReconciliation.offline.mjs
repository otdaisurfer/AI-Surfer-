import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { isAppRoute } from '../functions/app-routes.ts';
import { saveWaveAuditLead } from '../src/features/wave-audit/leadCapture.ts';
import { getServiceOffer } from '../src/pages/members/serviceOffers.ts';
import { TOOLKIT_OFFERS } from '../src/pages/toolkit/constants.ts';
import { translate } from '../src/features/languages/copy.ts';

const read = path => readFileSync(path, 'utf8');

test('preserve both editions and separate the audit even at the same price', () => {
  assert.deepEqual(TOOLKIT_OFFERS.map(({ id, price, priceLabel, href }) => [id, price, priceLabel, href]), [
    ['essential', 67, '$67', 'https://buy.stripe.com/14AeVd0hl7lg5aO9ZZ4gg0z'],
    ['complete', 97, '$97', 'https://buy.stripe.com/4gMbJ11lp9to1YC5JJ4gg0y'],
  ]);
  for (const offer of TOOLKIT_OFFERS) assert.match(offer.note, /28-page/);
  const audit = getServiceOffer('aeo-wave-audit');
  assert.equal(audit.price, 97);
  assert.equal(audit.checkoutUrl, 'https://buy.stripe.com/eVq4gzaVZ350cDg5JJ4gg0a');
  const review = getServiceOffer('ai-lead-leak-finder');
  assert.equal(review.name, 'Lead Leak Review');
  assert.equal(review.price, 197);
  for (const slug of ['wave-check-toolkit', 'wave-check-toolkit-complete', 'aeo-wave-audit', 'ai-lead-leak-finder']) {
    assert.ok(isAppRoute('/products/' + slug));
    assert.ok(read('public/sitemap.xml').includes('/products/' + slug + '</loc>'));
  }
});

test('buyer returns keep the private downloader without sales links or purchase beacons', () => {
  for (const page of ['ToolkitAccess', 'ToolkitDownload']) {
    const source = read('src/pages/toolkit/' + page + '.tsx');
    assert.match(source, /<ToolkitPaidDownload/);
    assert.match(source, /28-page/i);
    assert.match(source, /noindex, nofollow/);
    assert.doesNotMatch(source, /useToolkitPurchase|trackMeta|buy\.stripe\.com|<iframe|notion\.site|app\.notion\.com|20-page/i);
  }
});

test('no Meta loader, purchase attribution or new Facebook permissions in the funnel', () => {
  for (const file of ['public/_headers', 'functions/videos/byte-range.ts', 'src/components/GaTracker.tsx',
    'src/lib/ga4.ts', 'src/lib/funnelAnalytics.ts', 'src/pages/wave-audit/WaveAudit.tsx',
    'src/pages/wave-audit/FullWaveReport.tsx', 'src/pages/toolkit/ToolkitPaidDownload.tsx']) {
    assert.doesNotMatch(read(file), /fbq\s*\(|connect\.facebook\.net|www\.facebook\.com|metaPixel|VITE_META_PIXEL_ID|trackMeta/i, file);
  }
});

test('saved reports and the public offer agree with the private master', () => {
  const source = read('src/pages/wave-audit/FullWaveReport.tsx');
  for (const part of ['28-page guide', '12 AI prompts plus 2 bonuses', '6 AI Fin social templates', '5-touch lead follow-up sequence']) {
    assert.ok(source.includes(part), part);
  }
  for (const file of ['src/pages/toolkit/Toolkit.tsx', 'src/pages/toolkit/ToolkitUpsell.tsx', 'public/llms.txt']) {
    assert.match(read(file), /28-page/);
    assert.doesNotMatch(read(file), /20-page|instant PDF/i);
  }
});

test('the save and retry messages are available in every supported language', () => {
  for (const language of ['es', 'fr', 'pt-BR', 'de']) {
    for (const label of ['Want to save your free Wave Check?', 'Save and view my report',
      'Enter your email to save your answers and open your free 30-day plan here.',
      "We couldn't confirm the save. Your score and first step are still here. Try again."]) {
      assert.notEqual(translate(language, label), label);
    }
  }
});

for (const returned of [undefined, 'other-receipt', 'expected']) {
  test('Wave Check checks the returned receipt: ' + String(returned), async t => {
    const bodies = [];
    t.mock.method(globalThis, 'fetch', async (url, init) => {
      assert.equal(url, '/api/wave-check-submit');
      bodies.push(JSON.parse(init.body));
      return Response.json({ status: 'saved', submissionId: returned });
    });
    const result = await saveWaveAuditLead({
      email: 'owner@example.invalid', submissionId: 'expected', source: 'wave-audit',
      answers: {}, result: { score: 50, opportunities: [], topCategory: 'test', recommendedAgent: 'test' },
    });
    const matched = returned === 'expected';
    assert.equal(result.status, matched ? 'saved' : 'uncertain');
    assert.equal(bodies.length, matched ? 1 : 2);
    assert.ok(bodies.every(body => body.submission_id === 'expected'));
  });
}

test('free results keep recovery visible and defer checkout until after the free plan', () => {
  const check = read('src/pages/wave-audit/WaveAudit.tsx');
  assert.match(check, /<PurchaseHelpLink language=\{language\}/);
  assert.doesNotMatch(check, /<ToolkitUpsell|<WaveAuditOffer|buy\.stripe\.com|trackWaveCheckLead/);
  const report = read('src/pages/wave-audit/FullWaveReport.tsx');
  assert.ok(report.indexOf('30-Day Wave Plan') >= 0);
  assert.ok(report.indexOf('30-Day Wave Plan') < report.indexOf('<WaveAuditOffer'));
  assert.ok(report.indexOf('30-Day Wave Plan') < report.indexOf('href={essential.href}'));
});

test('a failed claim presents support without any checkout or direct file link', () => {
  const page = read('src/pages/toolkit/ToolkitPaidDownload.tsx');
  assert.match(page, /status === 'receiptHelp'/);
  assert.match(page, /href="\/support#purchase-help"/);
  assert.match(page, /Do not pay again/);
  assert.doesNotMatch(page, /buy\.stripe\.com|href="[^"]*\.pdf|notion\.site|session_id/);
});
