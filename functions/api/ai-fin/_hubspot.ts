import type { LeadDraft } from '../../../src/features/ai-fin/contracts';
import type { HubSpotSyncStatus } from '../../../src/server/wave-check/hubspotRetry';

const AI_SURFER_PORTAL = 246905480;
const objects = '/crm/v3/objects';

// Two non-customer Wave Check test records verified in portal 246905480.
// Request only IDs and creation times. If either is deleted or merged, stop
// delivery for manual review until the verification records are refreshed.
const testRecords = [
  { id: '628602377928', createdAt: '2026-12-20T17:47:44.794Z' },
  { id: '628619516615', createdAt: '2026-12-20T17:50:36.432Z' },
];

class HubSpotError extends Error {
  constructor(readonly status: number) { super('HubSpot request failed'); }
}

// Only the consent form can call this path. Never send the chat transcript,
// change an existing contact, subscribe anyone or create a deal.
export async function syncAiFinRequest(
  lead: LeadDraft, receipt: string, token?: string,
  onReview?: (reason: string) => void,
): Promise<HubSpotSyncStatus> {
  if (!token?.trim()) {
    onReview?.('missing credential');
    return 'not_configured';
  }
  let stage = 'account';
  const failed = (reason: string) => {
    onReview?.(stage + ' ' + reason);
    return 'failed' as const;
  };
  const request = async (path: string, body?: object) => {
    const response = await fetch('https://api.hubapi.com' + path, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + token.trim(), 'Content-Type': 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(3000),
      // Workers on our compatibility date reject 'error'. Never follow redirects.
      redirect: 'manual',
    });
    if (!response.ok) throw new HubSpotError(response.status);
    return response.json() as Promise<{
      portalId?: number; id?: string; status?: string; numErrors?: number;
      results?: { id: string; createdAt?: string; archived?: boolean }[];
    }>;
  };

  try {
    try {
      const account = await request('/account-info/v3/details');
      if (account.portalId !== AI_SURFER_PORTAL) return failed('mismatch');
    } catch (error) {
      // A contact-only service key may lack the account-info OAuth scope.
      // Never override a portal mismatch, invalid token or transient failure.
      if (!(error instanceof HubSpotError) || error.status !== 403) throw error;
      stage = 'account 403 / verification';
      const batch = await request(objects + '/contacts/batch/read', {
        properties: ['hs_object_id'], propertiesWithHistory: [],
        inputs: testRecords.map(({ id }) => ({ id })),
      });
      const records = batch.results;
      if (batch.status !== 'COMPLETE' || batch.numErrors ||
          !Array.isArray(records) || records.length !== testRecords.length ||
          !testRecords.every(expected => records.some(record =>
            record.id === expected.id && record.createdAt === expected.createdAt &&
            record.archived === false))) return failed('mismatch');
    }

    const find = async () => {
      stage = 'search';
      const result = await request(objects + '/contacts/search', {
        filterGroups: [{ filters: [{ propertyName: 'email', operator: 'EQ', value: lead.email }] }],
        limit: 2, properties: ['email'],
      });
      if (!Array.isArray(result.results) || result.results.length > 1) throw new Error('Invalid match');
      if (result.results.length && !result.results[0]?.id) throw new Error('Missing contact ID');
      return result.results[0]?.id;
    };
    let id: string | undefined = await find();
    if (!id) {
      const [firstname, ...rest] = lead.name.split(/\s+/);
      try {
        stage = 'create';
        const contact = await request(objects + '/contacts', {
          properties: {
            email: lead.email, firstname, lifecyclestage: 'lead',
            ...(rest.length ? { lastname: rest.join(' ') } : {}),
            ...(lead.company ? { company: lead.company } : {}),
          },
        });
        id = contact.id;
      } catch (error) {
        if (!(error instanceof HubSpotError) || error.status !== 409) throw error;
        id = await find();
      }
    }
    if (!id) return failed('missing ID');
    stage = 'note';
    const lines = [
      'AI Fin • Follow-up requested on aisurfer.surf',
      'Name: ' + lead.name,
      lead.company && 'Company: ' + lead.company,
      'Request: ' + lead.problem,
      'Preferred contact: ' + (lead.preferredContactMethod || 'Email'),
      'Consent for this request only: ' + lead.consentAt,
      'AI Fin receipt: ' + receipt,
    ];
    const note = await request(objects + '/notes', {
      properties: {
        hs_timestamp: new Date().toISOString(),
        hs_note_body: lines.filter(Boolean).map(line => String(line)
          .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
          .replace(/[\r\n]+/g, ' ')).join('<br>'),
      },
      associations: [{
        to: { id }, types: [{ associationCategory: 'HUBSPOT_DEFINED', associationTypeId: 202 }],
      }],
    });
    return note.id ? 'synced' : failed('missing ID');
  } catch (error) {
    // Never persist provider text, credentials or visitor details.
    if (error instanceof HubSpotError) return failed('HTTP ' + error.status);
    if (error instanceof Error && error.name === 'TimeoutError') return failed('timeout');
    return failed('unconfirmed');
  }
}
