import {
  DEFAULT_HUBSPOT_TIMEOUT_MS,
  type D1Like,
  type WaveCheckHubSpotContext,
  drainHubSpotRetryQueue,
  enqueueHubSpotRetry,
  syncHubSpotContact,
} from "../../src/server/wave-check/hubspotRetry";

type WaveCheckStorage = { url?: string; serviceRoleKey?: string };
const RATE_LIMIT_WINDOW_SECONDS = 600;
const RATE_LIMIT_MAX_SUBMISSIONS = 8;

type WaveCheckSubmission = {
  submission_id: string;
  email: string;
  answers: Record<string, string>;
  score: number;
  top_category: string;
  opportunities: string[];
  recommended_agent: string;
  confidence_label: string;
  source: "wave-audit";
  report_version: number;
  // Optional contact details. The current Wave Check form does not collect these;
  // they are forwarded to Zapier only if a future form version sends them.
  first_name?: string;
  firstName?: string;
  business_name?: string;
  businessName?: string;
};

type RateLimitCheck = (request: Request) => Promise<boolean>;
type BackgroundHubSpotHandoff = (
  email: string,
  submissionId: string,
  context: WaveCheckHubSpotContext,
) => void;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

function isUuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function isValidSubmission(value: unknown): value is WaveCheckSubmission {
  if (!value || typeof value !== "object") return false;
  const row = value as Partial<WaveCheckSubmission>;
  return Boolean(
    isUuid(row.submission_id) &&
    typeof row.email === "string" && row.email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email.trim()) &&
    row.answers && typeof row.answers === "object" && !Array.isArray(row.answers) &&
    Object.entries(row.answers).length <= 20 &&
    Object.entries(row.answers).every(([key, answer]) => key.length <= 80 && typeof answer === "string" && answer.length <= 500) &&
    Number.isInteger(row.score) && Number(row.score) >= 0 && Number(row.score) <= 100 &&
    typeof row.top_category === "string" && row.top_category.length > 0 && row.top_category.length <= 200 &&
    Array.isArray(row.opportunities) && row.opportunities.length <= 20 &&
    row.opportunities.every(o => typeof o === "string" && o.length <= 500) &&
    typeof row.recommended_agent === "string" && row.recommended_agent.length <= 200 &&
    typeof row.confidence_label === "string" && row.confidence_label.length <= 200 &&
    row.source === "wave-audit" &&
    row.report_version === 1
  );
}

async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function makeD1RateLimitCheck(db?: D1Like): RateLimitCheck | undefined {
  if (!db) return undefined;

  return async (request) => {
    const clientIp = request.headers.get("CF-Connecting-IP");
    if (!clientIp) return false;

    const key = await sha256(clientIp);
    const now = Math.floor(Date.now() / 1000);
    const cutoff = now - RATE_LIMIT_WINDOW_SECONDS;

    await db.prepare(`
      CREATE TABLE IF NOT EXISTS wave_check_rate_limits (
        client_key TEXT PRIMARY KEY,
        window_start INTEGER NOT NULL,
        count INTEGER NOT NULL
      )
    `).run();

    await db.prepare(`
      INSERT INTO wave_check_rate_limits (client_key, window_start, count)
      VALUES (?, ?, 1)
      ON CONFLICT(client_key) DO UPDATE SET
        window_start = CASE WHEN wave_check_rate_limits.window_start < ? THEN excluded.window_start ELSE wave_check_rate_limits.window_start END,
        count = CASE WHEN wave_check_rate_limits.window_start < ? THEN 1 ELSE wave_check_rate_limits.count + 1 END
    `).bind(key, now, cutoff, cutoff).run();

    const row = await db.prepare(
      "SELECT count FROM wave_check_rate_limits WHERE client_key = ?",
    ).bind(key).first<{ count: number }>();

    return !row || row.count <= RATE_LIMIT_MAX_SUBMISSIONS;
  };
}

async function runBackgroundHubSpotHandoff(
  db: D1Like | undefined,
  email: string,
  submissionId: string,
  context: WaveCheckHubSpotContext,
  accessToken?: string,
  timeoutMs = DEFAULT_HUBSPOT_TIMEOUT_MS,
) {
  const status = await syncHubSpotContact(email, accessToken, timeoutMs, context);
  if (status === "failed" && db) {
    await enqueueHubSpotRetry(db, email, submissionId, context);
  }

  await drainHubSpotRetryQueue(db, accessToken, timeoutMs);
}

const ZAPIER_HOOK_TIMEOUT_MS = 5000;

type ZapierWaveCheckLead = {
  email: string;
  first_name: string | null;
  business_name: string | null;
  submission_id: string;
  score: number;
  top_category: string;
  opportunities: string[];
  recommended_agent: string;
  confidence_label: string;
  answers: Record<string, string>;
  source: "wave-audit";
  submitted_at: string;
};

export type ZapierHandoff = {
  hookUrl?: string;
  waitUntil?: (promise: Promise<unknown>) => void;
};

function optionalText(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, 200) : null;
}

export function buildZapierWaveCheckLead(
  submission: WaveCheckSubmission,
  submittedAt = new Date().toISOString(),
): ZapierWaveCheckLead {
  return {
    email: submission.email,
    first_name: optionalText(submission.first_name) ?? optionalText(submission.firstName),
    business_name: optionalText(submission.business_name) ?? optionalText(submission.businessName),
    submission_id: submission.submission_id,
    score: submission.score,
    top_category: submission.top_category,
    opportunities: submission.opportunities,
    recommended_agent: submission.recommended_agent,
    confidence_label: submission.confidence_label,
    answers: submission.answers,
    source: submission.source,
    submitted_at: submittedAt,
  };
}

// Best-effort POST of a saved Wave Check lead to the Zapier drip catch hook.
// Never throws: any failure is logged and swallowed so the form response is unaffected.
export async function postWaveCheckLeadToZapier(
  hookUrl: string,
  submission: WaveCheckSubmission,
  timeoutMs = ZAPIER_HOOK_TIMEOUT_MS,
): Promise<boolean> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(hookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildZapierWaveCheckLead(submission)),
      signal: controller.signal,
    });
    if (!response.ok) {
      console.error("Wave Check Zapier handoff failed", response.status);
      return false;
    }
    return true;
  } catch (error) {
    console.error("Wave Check Zapier handoff error", error instanceof Error ? error.name : "unknown");
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

function scheduleZapierHandoff(
  submission: WaveCheckSubmission,
  duplicate: boolean,
  zapier?: ZapierHandoff,
) {
  try {
    const hookUrl = zapier?.hookUrl?.trim();
    // Skip when the hook URL is not configured, or when this submission was already saved before.
    if (!hookUrl || duplicate) return;
    const task = postWaveCheckLeadToZapier(hookUrl, submission);
    if (zapier?.waitUntil) {
      zapier.waitUntil(task);
    } else {
      void task;
    }
  } catch (error) {
    console.error("Wave Check Zapier handoff scheduling failed", error);
  }
}

export async function handleWaveCheckSubmit(
  request: Request,
  hubSpotAccessToken?: string,
  hubSpotTimeoutMs = DEFAULT_HUBSPOT_TIMEOUT_MS,
  rateLimitCheck?: RateLimitCheck,
  backgroundHubSpotHandoff?: BackgroundHubSpotHandoff,
  zapierHandoff?: ZapierHandoff,
  storage?: WaveCheckStorage,
): Promise<Response> {
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);

  let submission: unknown;
  try {
    submission = await request.json();
  } catch {
    return json({ error: "Invalid JSON." }, 400);
  }

  if (!isValidSubmission(submission)) {
    return json({ error: "Invalid Wave Check submission." }, 400);
  }

  if (rateLimitCheck && !(await rateLimitCheck(request))) {
    return json({ error: "Too many Wave Check submissions. Please try again shortly." }, 429);
  }

  if (!storage?.url || !storage.serviceRoleKey) {
    return json({ error: "Wave Check secure storage is not configured." }, 503);
  }
  let storageOrigin: string;
  try {
    const url = new URL(storage.url);
    if (url.origin !== "https://mkgnyarwiscttobnytin.supabase.co" || url.username || url.password || url.pathname !== "/" || url.search || url.hash) throw new Error();
    storageOrigin = url.origin;
  } catch { return json({ error: "Wave Check secure storage is not configured." }, 503); }

  const normalized: WaveCheckSubmission = {
    submission_id: submission.submission_id,
    email: submission.email.trim().toLowerCase(),
    answers: submission.answers,
    score: submission.score,
    top_category: submission.top_category,
    opportunities: submission.opportunities,
    recommended_agent: submission.recommended_agent,
    confidence_label: submission.confidence_label,
    source: "wave-audit",
    report_version: 1,
  };
  // Optional CRM-only fields are not allowed in the privileged database insert.
  const handoff = { ...normalized };
  for (const name of ["first_name", "firstName", "business_name", "businessName"] as const) {
    const value = submission[name];
    if (typeof value === "string" && value.length <= 200) handoff[name] = value;
  }

  try {
    const response = await fetch(`${storageOrigin}/rest/v1/wave_audit_leads`, {
      method: "POST",
      redirect: "error",
      headers: {
        apikey: storage.serviceRoleKey,
        Authorization: `Bearer ${storage.serviceRoleKey}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify(normalized),
    });

    let duplicateSubmission = false;
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      const duplicate = response.status === 409 && detail.includes("23505");
      duplicateSubmission = duplicate;
      if (!duplicate) {
        console.error("Wave Check Supabase save failed", response.status);
        return json({ error: "Unable to confirm Wave Check save." }, 502);
      }
      const query = new URLSearchParams({ select: "submission_id,email", submission_id: "eq." + normalized.submission_id, limit: "1" });
      const receipt = await fetch(`${storageOrigin}/rest/v1/wave_audit_leads?${query}`, {
        redirect: "error",
        headers: { apikey: storage.serviceRoleKey, Authorization: `Bearer ${storage.serviceRoleKey}` },
      });
      if (!receipt.ok) return json({ error: "Unable to confirm Wave Check save." }, 502);
      const rows = await receipt.json() as Array<{ submission_id?: string; email?: string }>;
      if (!Array.isArray(rows) || rows.length !== 1 || rows[0].submission_id !== normalized.submission_id ||
          rows[0].email !== normalized.email) {
        return json({ error: "Unable to confirm Wave Check save." }, 409);
      }
      // Existing verified receipt: background recovery owns retries. Never resend or resync from untrusted replay.
      return json({ status: "saved", submissionId: normalized.submission_id, hubspotStatus: "already_saved" });
    }

    const hubSpotContext: WaveCheckHubSpotContext = {
      submissionId: normalized.submission_id,
      score: normalized.score,
      topCategory: normalized.top_category,
      recommendedAgent: normalized.recommended_agent,
      confidenceLabel: normalized.confidence_label,
      opportunities: normalized.opportunities,
    };

    if (backgroundHubSpotHandoff) {
      backgroundHubSpotHandoff(normalized.email, normalized.submission_id, hubSpotContext);
      scheduleZapierHandoff(handoff, duplicateSubmission, zapierHandoff);
      return json({
        status: "saved",
        submissionId: normalized.submission_id,
        hubspotStatus: "queued",
      });
    }

    const hubspotStatus = await syncHubSpotContact(
      normalized.email,
      hubSpotAccessToken,
      hubSpotTimeoutMs,
      hubSpotContext,
    );
    scheduleZapierHandoff(handoff, duplicateSubmission, zapierHandoff);
    return json({
      status: "saved",
      submissionId: normalized.submission_id,
      hubspotStatus,
    });
  } catch (error) {
    console.error("Wave Check same-origin save failed", error);
    return json({ error: "Unable to confirm Wave Check save." }, 502);
  }
}

type WaveCheckEnv = {
  HUBSPOT_ACCESS_TOKEN?: string;
  OTDAISURFER?: D1Like;
  ZAPIER_WAVE_CHECK_HOOK_URL?: string;
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
};

export const onRequestPost: PagesFunction<WaveCheckEnv> = async ({
  request,
  env,
  waitUntil,
}) => {
  // In production, do not bypass the D1 rate limiter when a binding is missing.
  if (!env.OTDAISURFER) return json({ error: "Wave Check protection is not configured." }, 503);
  return handleWaveCheckSubmit(
    request,
    env.HUBSPOT_ACCESS_TOKEN,
    DEFAULT_HUBSPOT_TIMEOUT_MS,
    makeD1RateLimitCheck(env.OTDAISURFER),
    env.OTDAISURFER
      ? (email, submissionId, context) => waitUntil(
        env.HUBSPOT_ACCESS_TOKEN
          ? runBackgroundHubSpotHandoff(
            env.OTDAISURFER,
            email,
            submissionId,
            context,
            env.HUBSPOT_ACCESS_TOKEN,
          )
          : enqueueHubSpotRetry(
            env.OTDAISURFER,
            email,
            submissionId,
            context,
          ),
      )
      : undefined,
    {
      hookUrl: env.ZAPIER_WAVE_CHECK_HOOK_URL,
      waitUntil: (promise) => waitUntil(promise),
    },
    { url: env.SUPABASE_URL, serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY },
  );
};
