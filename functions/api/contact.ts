import { z } from "zod";
import { createServerSupabase, type AiFinEnv } from "./ai-fin/_auth";
import { saveLead } from "./ai-fin/_lead";
import type { LeadDraft } from "../../src/features/ai-fin/contracts";

const ContactSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(40).optional(),
  business: z.string().trim().min(1).max(160),
  message: z.string().trim().min(1).max(1200),
  consent: z.literal(true),
  consentAt: z.string().datetime(),
  source: z.enum(["contact", "lead-leak-finder"]),
});

type ContactEnv = AiFinEnv & {
  HUBSPOT_ACCESS_TOKEN?: string;
};

type SaveLead = (
  supabase: ReturnType<typeof createServerSupabase>,
  draft: LeadDraft,
  hubSpotAccessToken?: string,
  source?: string,
) => Promise<{ id: string }>;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export async function handleContactSubmit(
  request: Request,
  env: Partial<ContactEnv>,
  save: SaveLead = saveLead,
): Promise<Response> {
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Invalid JSON." }, 400);
  }

  const parsed = ContactSchema.safeParse(payload);
  if (!parsed.success) return json({ error: "Check the required fields and the consent box." }, 400);

  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return json({ error: "Lead capture is not configured." }, 503);
  }

  const lead = parsed.data;
  const phone = lead.phone?.trim();
  const draft: LeadDraft = {
    name: lead.name,
    email: lead.email,
    company: lead.business,
    problem: phone ? `Phone: ${phone}\n\n${lead.message}` : lead.message,
    preferredContactMethod: phone ? `Phone ${phone}` : "Email",
    consent: true,
    consentAt: lead.consentAt,
  };

  try {
    const supabase = createServerSupabase({
      SUPABASE_URL: env.SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY: env.SUPABASE_SERVICE_ROLE_KEY,
    });
    const saved = await save(supabase, draft, env.HUBSPOT_ACCESS_TOKEN, lead.source);
    return json({ status: "saved", id: saved.id, source: lead.source });
  } catch (error) {
    console.error("Contact lead save failed", error);
    return json({ error: "Unable to save this message." }, 502);
  }
}

export const onRequestPost: PagesFunction<ContactEnv> = async ({ request, env }) =>
  handleContactSubmit(request, env);
