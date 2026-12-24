import type { SupabaseClient } from '@supabase/supabase-js';
import { syncAiFinRequest } from './_hubspot';
import { z } from 'zod';
import type { LeadDraft } from '../../../src/features/ai-fin/contracts';
import {
  syncHubSpotContact,
  type HubSpotSyncStatus,
} from '../../../src/server/wave-check/hubspotRetry';

const LeadSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254),
  company: z.string().trim().max(160).optional(),
  website: z.string().trim().url().max(500).optional(),
  problem: z.string().trim().min(1).max(1200),
  budgetRange: z.string().trim().max(120).optional(),
  preferredContactMethod: z.string().trim().max(120).optional(),
  consent: z.literal(true),
  consentAt: z.string().datetime(),
});

function rejectMarkup(value: string | undefined, field: string): void {
  if (value && /[<>]/.test(value)) {
    throw new Error(`Invalid ${field}`);
  }
}

export function validateLeadDraft(input: LeadDraft): LeadDraft {
  const parsed = LeadSchema.parse(input);

  rejectMarkup(parsed.name, 'name');
  rejectMarkup(parsed.company, 'company');
  rejectMarkup(parsed.problem, 'problem');
  rejectMarkup(parsed.budgetRange, 'budget range');
  rejectMarkup(parsed.preferredContactMethod, 'preferred contact method');

  return {
    ...parsed,
    email: parsed.email.toLowerCase(),
  };
}

// A retry of the same consented form carries the same timestamp and values.
// Atomically claim that submission with the existing UUID primary key.
async function receiptId(lead: LeadDraft) {
  const bytes = new TextEncoder().encode('ai-fin/v1/' + JSON.stringify(lead));
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  hash[6] = (hash[6] & 15) | 128;
  hash[8] = (hash[8] & 63) | 128;
  const hex = Array.from(hash.slice(0, 16), n => n.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

export async function saveLead(
  supabase: SupabaseClient,
  draft: LeadDraft,
  hubSpotAccessToken?: string,
  source = 'ai-fin',
): Promise<{ id: string; hubspotStatus: HubSpotSyncStatus }> {
  const lead = validateLeadDraft(draft);
  const leadSource = source === 'contact' || source === 'lead-leak-finder' ? source : 'ai-fin';

  const receipt = leadSource === 'ai-fin' ? await receiptId(lead) : null;
  const { data, error } = await supabase
    .from('ai_fin_leads')
    .insert({
      ...(receipt ? { id: receipt, summary: 'AI Fin • HubSpot pending' } : {}),
      name: lead.name,
      email: lead.email,
      company: lead.company ?? null,
      website: lead.website ?? null,
      problem: lead.problem,
      budget_range: lead.budgetRange ?? null,
      preferred_contact_method: lead.preferredContactMethod ?? null,
      source: leadSource,
      consent_at: lead.consentAt,
      notification_status: 'pending',
    })
    .select('id')
    .single();

  if (error?.code === '23505' && receipt) {
    const previous = await supabase.from('ai_fin_leads').select('summary')
      .eq('id', receipt).eq('source', 'ai-fin').single();
    if (!previous.error && previous.data) {
      return { id: receipt, hubspotStatus: previous.data.summary === 'AI Fin • HubSpot synced' ? 'synced' : 'failed' };
    }
  }
  if (error || !data?.id) {
    throw new Error('AI Fin could not save this lead');
  }

  if (receipt) {
    let reason = 'unconfirmed';
    const hubspotStatus = await syncAiFinRequest(lead, receipt, hubSpotAccessToken,
      value => { reason = value; });
    // Keep email notification_status independent of CRM delivery. Pending or
    // review rows are for manual reconciliation, never blind note replays.
    const summary = hubspotStatus === 'synced' ? 'AI Fin • HubSpot synced' : 'AI Fin • HubSpot review • ' + reason;
    try {
      const result = await supabase.from('ai_fin_leads').update({ summary })
        .eq('id', receipt).eq('summary', 'AI Fin • HubSpot pending');
      if (result.error) throw result.error;
    } catch {
      console.warn('AI Fin CRM status pending', receipt);
    }
    if (hubspotStatus !== 'synced') console.warn('AI Fin CRM review required', receipt);
    return { id: receipt, hubspotStatus };
  }
  const hubspotStatus = await syncHubSpotContact(
    lead.email,
    hubSpotAccessToken,
  );

  return { id: String(data.id), hubspotStatus };
}
