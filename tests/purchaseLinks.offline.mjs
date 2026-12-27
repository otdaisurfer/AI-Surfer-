import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { onRequest } from '../functions/[[path]].ts';
import { safeAuthReturnPath } from '../src/pages/auth/authReturn.ts';
import { toolkitLoginPath } from '../src/pages/toolkit/toolkitBuyerClient.ts';
import { isAppRoute } from '../functions/app-routes.ts';

const site = 'https://aisurfer.surf';
const handler = (url, method = 'GET') => onRequest({
  request: new Request(url, { method }),
  next: async () => new Response(null, { status: method === 'GET' || method === 'HEAD' ? 404 : 405 }),
  env: { ASSETS: { fetch: async req => {
    assert.equal(new URL(req.url).pathname, '/_shell.html');
    assert.equal(new URL(req.url).search, '');
    return new Response('<html><body>app</body></html>');
  } } },
});

for (const host of [site, 'https://www.aisurfer.surf']) {
  for (const suffix of ['', '/']) {
    for (const method of ['GET', 'HEAD']) {
      test(method + ' ' + host + '/purchases' + suffix + ' drops old order data', async () => {
        const res = await handler(host + '/purchases' + suffix + '?session_id=example&returnTo=https://example.invalid&email=private', method);
        assert.equal(res.status, 302);
        assert.equal(res.headers.get('Location'), site + '/support#purchase-help');
        assert.equal(res.headers.get('Referrer-Policy'), 'no-referrer');
        assert.equal(res.headers.get('Cache-Control'), 'private, no-store');
        assert.equal(res.headers.get('CDN-Cache-Control'), 'no-store');
        assert.equal(res.headers.get('Set-Cookie'), null);
        assert.equal(await res.text(), '');
        assert.equal((await handler(res.headers.get('Location'), method)).status, 200);
      });
    }
  }
}
for (const path of ['/bronze', '/purchase', '/purchases/history', '/purchases//', '/purchases-extra', '/products/no-such-offer']) {
  test('keep missing ' + path, async () => assert.equal((await handler(site + path)).status, 404));
}
test('unrelated origins, APIs and write methods bypass the redirect', async () => {
  for (const host of ['https://preview.invalid', site + '.example.invalid', site + ':8443']) {
    assert.equal((await handler(host + '/purchases')).status, 404);
  }
  assert.equal((await handler(site + '/api/purchases')).status, 404);
  for (const method of ['POST', 'PUT', 'DELETE']) assert.equal((await handler(site + '/purchases', method)).status, 405);
});
for (const path of ['/toolkit-download', '/toolkit-access']) {
  test(path + ' normalizes sign-in and never sends receipt data through login', async () => {
    for (const suffix of ['', '/']) {
      const url = site + path + suffix;
      const response = await handler(url);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
      assert.equal(response.headers.get('Set-Cookie'), null);
      assert.equal(toolkitLoginPath(path + suffix), '/login?returnTo=' + encodeURIComponent(path));
      assert.equal(safeAuthReturnPath(url + '?session_id=example#old', site), path);
      assert.equal(safeAuthReturnPath('https://example.invalid' + path + suffix, site), '/members');
      const clean = await handler(url + '?session_id=cs_test_synthetic');
      assert.equal(clean.status, 303);
      assert.equal(clean.headers.get('Location'), url);
      assert.match(clean.headers.get('Set-Cookie') ?? '', /Max-Age=0/);
    }
  });
}
test('public help is distinct from checkout and the protected intake', () => {
  const source = readFileSync('src/pages/support/Support.tsx', 'utf8');
  const section = source.split('id="purchase-help"')[1].split('</section>')[0];
  assert.deepEqual([...section.matchAll(/href="([^"]+)"/g)].map(m => m[1]),
    ['/toolkit-download', '/toolkit-access', '/audit/success?payment_link=1']);
  assert.match(section, /Do not pay again/);
  assert.doesNotMatch(section, /stripe\.com|session_id|\.pdf|notion\.|\/pricing|\/audit\/intake|<form|\/api\//i);
  assert.match(readFileSync('public/_redirects', 'utf8'), /^\/wave-audit\s+\/wave-check\s+302/m);
  for (const path of ['/wave-check', '/products/aeo-wave-audit', '/audit/checkout', '/audit/success', '/support']) {
    assert.equal(isAppRoute(path), true);
  }
});

for (const path of ['/audit/success', '/audit/intake', '/audit/report/order-test']) {
  for (const method of ['GET', 'HEAD']) {
    test(method + ' ' + path + ' keeps Audit references private without granting access', async () => {
      for (const suffix of ['', '/']) {
        const res = await handler(site + path + suffix + '?session_id=cs_test_private', method);
        assert.equal(res.status, 200);
        assert.equal(res.headers.get('Cache-Control'), 'private, no-store');
        assert.equal(res.headers.get('CDN-Cache-Control'), 'no-store');
        assert.equal(res.headers.get('Referrer-Policy'), 'no-referrer');
        assert.equal(res.headers.get('X-Robots-Tag'), 'noindex, nofollow');
        assert.equal(res.headers.get('Set-Cookie'), null);
        assert.equal(res.headers.get('Location'), null);
        assert.equal(await res.text(), method === 'HEAD' ? '' : '<html><body>app</body></html>');
      }
    });
  }
}

test('public Audit checkout stays separate from private return routes', async () => {
  const res = await handler(site + '/audit/checkout');
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('X-Robots-Tag'), null);
  assert.equal(res.headers.get('Set-Cookie'), null);
});
