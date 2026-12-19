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
  AI_FIN_ALLOWED_ORIGINS?: string;
};

type SaveLead = (
  supabase: ReturnType<typeof createServerSupabase>,
  draft: LeadDraft,
  hubSpotAccessToken?: string,
  source?: string,
) => Promise<{ id: string }>;

export const CONTACT_MAX_BODY_BYTES = 32 * 1024;
export const CONTACT_RATE_LIMIT = 8;
const RATE_WINDOW_MS = 10 * 60 * 1000;

const PRODUCTION_ORIGINS = new Set([
  "https://aisurfer.surf",
  "https://www.aisurfer.surf",
  "https://aisurferotd.pages.dev",
]);

const PAGES_PREVIEW_HOST = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.aisurferotd\.pages\.dev$/i;

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

class ContactRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ContactRequestError";
  }
}

export function resetContactRateLimitsForTests() {
  rateBuckets.clear();
}

function json(body: unknown, status = 200, extraHeaders?: HeadersInit) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...Object.fromEntries(new Headers(extraHeaders).entries()),
    },
  });
}

function configuredOrigins(env: Partial<ContactEnv>): Set<string> {
  return new Set(
    (env.AI_FIN_ALLOWED_ORIGINS ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean),
  );
}

function isOriginAllowed(request: Request, env: Partial<ContactEnv>): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  if (PRODUCTION_ORIGINS.has(origin) || configuredOrigins(env).has(origin)) return true;

  try {
    const url = new URL(origin);
    if (url.username || url.password) return false;
    if (url.protocol === "https:" && PAGES_PREVIEW_HOST.test(url.hostname)) return true;
    if (url.protocol === "http:" && (url.hostname === "localhost" || url.hostname === "127.0.0.1")) return true;
  } catch {
    return false;
  }

  return false;
}

function rateKey(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

function consumeRateLimit(request: Request, now = Date.now()): { allowed: boolean; retryAfter: number } {
  if (rateBuckets.size > 500) {
    for (const [key, bucket] of rateBuckets) {
      if (now >= bucket.resetAt) rateBuckets.delete(key);
    }
  }

  const key = rateKey(request);
  const existing = rateBuckets.get(key);
  if (!existing || now >= existing.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { allowed: true, retryAfter: Math.ceil(RATE_WINDOW_MS / 1000) };
  }

  if (existing.count >= CONTACT_RATE_LIMIT) {
    return { allowed: false, retryAfter: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)) };
  }

  existing.count += 1;
  return { allowed: true, retryAfter: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)) };
}

async function readLimitedBody(request: Request): Promise<string> {
  const declared = Number(request.headers.get("content-length") ?? "");
  if (Number.isFinite(declared) && declared > CONTACT_MAX_BODY_BYTES) {
    throw new ContactRequestError("Message is too large.", 413);
  }

  if (!request.body) return "";

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > CONTACT_MAX_BODY_BYTES) {
        await reader.cancel().catch(() => undefined);
        throw new ContactRequestError("Message is too large.", 413);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

async function readPayload(request: Request): Promise<unknown> {
  const raw = await readLimitedBody(request);
  try {
    return JSON.parse(raw);
  } catch {
    throw new ContactRequestError("Invalid JSON.", 400);
  }
}

export async function handleContactSubmit(
  request: Request,
  env: Partial<ContactEnv>,
  save: SaveLead = saveLead,
): Promise<Response> {
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);

  if (!isOriginAllowed(request, env)) {
    return json({ error: "Origin not allowed." }, 403);
  }

  const limit = consumeRateLimit(request);
  if (!limit.allowed) {
    return json(
      { error: "Too many messages. Please try again shortly." },
      429,
      { "Retry-After": String(limit.retryAfter) },
    );
  }

  let payload: unknown;
  try {
    payload = await readPayload(request);
  } catch (error) {
    if (error instanceof ContactRequestError) return json({ error: error.message }, error.status);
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
