import type { LeadDraft } from '../../../src/features/ai-fin/contracts';
import type { HubSpotSyncStatus } from '../../../src/server/wave-check/hubspotRetry';

const AI_SURFER_PORTAL = 246905480;
const objects = '/crm/v3/objects';

// Only the consent form can call this path. Never send the chat transcript,
// change an existing contact, subscribe anyone or create a deal.
export async function syncAiFinRequest(
  lead: LeadDraft, receipt: string, token?: string,
): Promise<HubSpotSyncStatus> {
  if (!token?.trim()) return 'not_configured';
  const request = async (path: string, body?: object) => {
    const response = await fetch('https://api.hubapi.com' + path, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(3000),
      redirect: 'error',
    });
    if (!response.ok) throw response.status;
    return response.json() as Promise<{
      portalId?: number; results?: { id: string }[]; id?: string;
    }>;
  };

  try {
    const account = await request('/account-info/v3/details');
    if (account.portalId !== AI_SURFER_PORTAL) return 'failed';

    const find = async () => {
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
        const contact = await request(objects + '/contacts', {
          properties: {
            email: lead.email, firstname, lifecyclestage: 'lead',
            ...(rest.length ? { lastname: rest.join(' ') } : {}),
            ...(lead.company ? { company: lead.company } : {}),
          },
        });
        id = contact.id;
      } catch (status) {
        if (status !== 409) throw status;
        id = await find();
      }
    }
    if (!id) return 'failed';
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
    return note.id ? 'synced' : 'failed';
  } catch {
    // Provider exceptions can contain contact details or credentials.
    return 'failed';
  }
}
