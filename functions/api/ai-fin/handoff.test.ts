// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleAiFinChat } from './chat';
import { createAiFinAgent } from './_agent';
import { syncAiFinRequest } from './_hubspot';

const lead = {
  name: 'Sky Blue', email: 'SKY@example.test', problem: 'Bookings & follow-up',
  consent: true as const, consentAt: '2026-12-23T12:00:00.000Z',
};
const origin = 'https://aisurfer.surf';
async function submit(draft: unknown, token = 'fake') {
  const request = new Request(origin + '/api/ai-fin/chat', {
    method: 'POST', headers: { origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'public', message: 'Request contact', lead: draft }),
  });
  const response = await handleAiFinChat(request, {
    SUPABASE_URL: 'https://local.invalid', SUPABASE_SERVICE_ROLE_KEY: 'fake',
    HUBSPOT_ACCESS_TOKEN: token, OPENAI_API_KEY: '',
  });
  return { status: response.status, body: await response.json() };
}

function simulate(opts: { portal?: number; failNote?: boolean; failDb?: boolean } = {}) {
  const rows = new Map<string, any>();
  const calls: string[] = [];
  const notes: any[] = [];
  vi.stubGlobal('fetch', async (input: any, init: RequestInit = {}) => {
    const url = new URL(String(input));
    const data = init.body ? JSON.parse(String(init.body)) : null;
    calls.push(url.hostname + url.pathname);
    if (url.hostname === 'local.invalid' && url.pathname === '/rest/v1/ai_fin_leads') {
      if (init.method === 'POST') {
        if (opts.failDb) return Response.json({ code: '42501' }, { status: 403 });
        if (rows.has(data.id)) return Response.json({ code: '23505' }, { status: 409 });
        rows.set(data.id, data);
        return Response.json({ id: data.id }, { status: 201 });
      }
      const row = rows.get(url.searchParams.get('id')?.slice(3) || '');
      if (init.method === 'PATCH') Object.assign(row, data);
      return Response.json(row);
    }
    if (url.hostname !== 'api.hubapi.com') throw new Error('Unexpected endpoint');
    if (url.pathname === '/account-info/v3/details') return Response.json({ portalId: opts.portal ?? 246905480 });
    if (url.pathname.endsWith('/contacts/search')) return Response.json({ results: [{ id: '42' }] });
    if (url.pathname.endsWith('/notes')) {
      notes.push(data);
      if (opts.failNote) return Response.json({}, { status: 403 });
      return Response.json({ id: '99' });
    }
    throw new Error('Unexpected CRM write');
  });
  return { rows, calls, notes };
}
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('AI Fin public contact handoff', () => {
  it('offers the form instead of model-initiated lead capture', () => {
    const agent = createAiFinAgent({ mode: 'public', knowledge: [], traceId: 'test' });
    expect(agent.tools.map(t => t.name)).not.toContain('capture_lead');
    expect(agent.instructions).toContain('Have the team contact me');
  });
  it.each([{ consent: false }, { consent: undefined }, { consentAt: '' }])('rejects unconfirmed requests %j', async fields => {
    const { calls } = simulate();
    expect((await submit({ ...lead, ...fields })).status).toBe(400);
    expect(calls).toHaveLength(0);
  });
  it('uses an existing contact once, even on replay, without an OpenAI key or model call', async () => {
    const { calls, rows, notes } = simulate();
    for (let i = 0; i < 2; i++) {
      const result = await submit(lead);
      expect(result.body).toMatchObject({ leadSaved: true, escalationRequired: false, recommendedProductId: 'free-wave-check' });
    }
    expect(rows.size).toBe(1);
    expect([...rows.values()][0]).toMatchObject({ source: 'ai-fin', email: 'sky@example.test', summary: 'AI Fin • HubSpot synced' });
    expect(notes).toHaveLength(1);
    expect(notes[0].associations[0].to.id).toBe('42');
    expect(notes[0].properties.hs_note_body).toContain('Bookings &amp; follow-up');
    expect(notes[0].properties.hs_note_body).toContain(lead.consentAt);
    expect(calls.some(url => url.endsWith('/contacts') || url.includes('openai'))).toBe(false);
  });
  it.each(['missing token', 'wrong portal', 'note denied'])('preserves a reviewable request on %s', async reason => {
    const { rows, calls } = simulate({ portal: reason === 'wrong portal' ? 1 : undefined, failNote: true });
    const result = await submit(lead, reason === 'missing token' ? '' : 'test');
    expect(result.body).toMatchObject({ leadSaved: true, escalationRequired: true });
    expect(result.body.answer).toContain('unconfirmed');
    expect([...rows.values()][0].summary).toContain('HubSpot review');
    if (reason !== 'note denied') expect(calls.join()).not.toContain('/crm/');
    if (reason === 'missing token') expect(calls.join()).not.toContain('hubapi');
  });
  it('never sends contact details after a database error', async () => {
    const { calls } = simulate({ failDb: true });
    expect((await submit(lead)).status).toBe(503);
    expect(calls.join()).not.toContain('hubapi');
  });
  it('recovers a conflicting contact creation by looking up the email again', async () => {
    const api = vi.fn()
      .mockResolvedValueOnce(Response.json({ portalId: 246905480 }))
      .mockResolvedValueOnce(Response.json({ results: [] }))
      .mockResolvedValueOnce(Response.json({}, { status: 409 }))
      .mockResolvedValueOnce(Response.json({ results: [{ id: 'matched' }] }))
      .mockResolvedValueOnce(Response.json({ id: 'note' }));
    vi.stubGlobal('fetch', api);
    expect(await syncAiFinRequest(lead, 'receipt', 'fake')).toBe('synced');
    expect(JSON.parse(api.mock.calls[4][1].body).associations[0].to.id).toBe('matched');
  });
});

describe('HubSpot account verification with contact-only access', () => {
  const first = { id: '628602377928', createdAt: '2026-12-20T17:47:44.794Z', archived: false };
  const second = { id: '628619516615', createdAt: '2026-12-20T17:50:36.432Z', archived: false };
  const complete = { status: 'COMPLETE', results: [second, first] };
  function setup(batch: unknown, code = 403) {
    const api = vi.fn()
      .mockResolvedValueOnce(Response.json({ message: 'sensitive response' }, { status: code }))
      .mockResolvedValueOnce(Response.json(batch))
      .mockResolvedValueOnce(Response.json({ results: [] }))
      .mockResolvedValueOnce(Response.json({ id: '43' }, { status: 201 }))
      .mockResolvedValueOnce(Response.json({ id: '44' }, { status: 201 }));
    vi.stubGlobal('fetch', api);
    return api;
  }

  it('verifies both records before looking up the visitor and creating a contact and note', async () => {
    const api = setup(complete);
    expect(await syncAiFinRequest(lead, 'receipt', 'fake')).toBe('synced');
    expect(api).toHaveBeenCalledTimes(5);
    expect(api.mock.calls[1][0]).toBe('https://api.hubapi.com/crm/v3/objects/contacts/batch/read');
    expect(JSON.parse(api.mock.calls[1][1].body)).toEqual({
      properties: ['hs_object_id'], propertiesWithHistory: [], inputs: [{ id: first.id }, { id: second.id }],
    });
    expect(api.mock.calls[2][0]).toMatch(/contacts\/search$/);
    expect(JSON.parse(api.mock.calls[4][1].body).associations[0].to.id).toBe('43');
  });

  it.each([401, 404, 429, 500, 503])('stops at account HTTP %i', async code => {
    const api = setup(complete, code);
    const review = vi.fn();
    expect(await syncAiFinRequest(lead, 'receipt', 'fake', review)).toBe('failed');
    expect(review).toHaveBeenCalledWith('account HTTP ' + code);
    expect(api).toHaveBeenCalledTimes(1);
  });

  it.each([
    { ...complete, status: 'PENDING' }, { ...complete, numErrors: 1 },
    { ...complete, results: [first] }, { ...complete, results: [second, second] },
    { ...complete, results: [first, { ...second, archived: true }] },
    { ...complete, results: [first, { ...second, createdAt: first.createdAt }] },
    { ...complete, results: [first, { ...second, id: '999' }] },
  ])('withholds visitor information if the test records cannot be verified %#', async batch => {
    const api = setup(batch);
    expect(await syncAiFinRequest(lead, 'receipt', 'fake')).toBe('failed');
    expect(api).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(api.mock.calls)).not.toContain(lead.email);
  });

  it('keeps only a safe stage in the site record and does not expose the reason to visitors', async () => {
    const { rows } = simulate({ failNote: true });
    const result = await submit(lead);
    expect([...rows.values()][0].summary).toBe('AI Fin • HubSpot review • note HTTP 403');
    expect(JSON.stringify(result.body)).not.toContain('HTTP 403');
  });

  it('never passes raw error text to the review record', async () => {
    const review = vi.fn();
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('private ' + lead.email)));
    expect(await syncAiFinRequest(lead, 'receipt', 'fake', review)).toBe('failed');
    expect(review).toHaveBeenCalledWith('account unconfirmed');
  });
});

describe('Cloudflare-compatible redirect handling', () => {
  it.each([301, 302, 303, 307, 308])('stops at HTTP %i without forwarding credentials', async code => {
    const api = vi.fn().mockResolvedValueOnce(Response.redirect('https://elsewhere.invalid/', code));
    vi.stubGlobal('fetch', api);
    const review = vi.fn();
    expect(await syncAiFinRequest(lead, 'receipt', 'fake', review)).toBe('failed');
    expect(review).toHaveBeenCalledWith('account HTTP ' + code);
    expect(api).toHaveBeenCalledTimes(1);
    expect(api.mock.calls[0][1].redirect).toBe('manual');
  });
  it('stops on a note redirect after a verified contact match', async () => {
    const api = vi.fn()
      .mockResolvedValueOnce(Response.json({ portalId: 246905480 }))
      .mockResolvedValueOnce(Response.json({ results: [{ id: '42' }] }))
      .mockResolvedValueOnce(Response.redirect('https://elsewhere.invalid/', 307));
    vi.stubGlobal('fetch', api);
    const review = vi.fn();
    expect(await syncAiFinRequest(lead, 'receipt', 'fake', review)).toBe('failed');
    expect(review).toHaveBeenCalledWith('note HTTP 307');
    expect(api).toHaveBeenCalledTimes(3);
    expect(api.mock.calls.every(([, init]) => init.redirect === 'manual')).toBe(true);
  });
});
