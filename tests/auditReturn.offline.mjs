import assert from 'node:assert/strict';
import { test } from 'node:test';
import { auditIntakeTarget, directAuditSession } from '../src/pages/audit/auditReturn.ts';
import { safeAuthReturnPath } from '../src/pages/auth/authReturn.ts';

for (const query of [
  '', 'session_id=%20', 'paid=true&email=test%40example.invalid',
  'payment_link=1&session_id=cs_test_A', 'session_id=cs_test_A&payment_link=0&payment_link=%201%20',
  'session_id=cs_test_A&session_id=cs_test_B', 'session_id=&session_id=cs_test_A',
]) {
  test('manual recovery only for ' + (query || 'missing reference'), () => {
    const params = new URLSearchParams(query);
    assert.equal(auditIntakeTarget(params), null);
    assert.equal(directAuditSession(params), '');
  });
}

for (const id of ['cs_test_A', 'cs_test_A+B/&x=1#test']) {
  test('only one reference survives the sign-in return for ' + id, () => {
    const site = 'https://aisurfer.surf';
    const params = new URLSearchParams({ session_id: ' ' + id + ' ', paid: 'true', email: 'a@example.invalid' });
    const target = auditIntakeTarget(params);
    assert.equal(target, '/audit/intake?session_id=' + encodeURIComponent(id));
    assert.equal(safeAuthReturnPath(target, site), target);
    assert.equal(directAuditSession(new URL(target, site).searchParams), id);
    assert.equal(safeAuthReturnPath('https://example.invalid' + target, site), '/members');
  });
}
