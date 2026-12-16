export const PUBLIC_LEAD_FALLBACK = "We couldn't send your message. Call or text (843) 870-4590 or email oceantidedropservice@gmail.com.";

export type PublicLeadSource = "contact" | "lead-leak-finder";

export type PublicLeadInput = {
  name: string;
  email: string;
  phone?: string;
  business: string;
  message: string;
  source: PublicLeadSource;
};

export async function submitPublicLead(input: PublicLeadInput): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: input.name,
        email: input.email,
        phone: input.phone?.trim() || undefined,
        business: input.business,
        message: input.message,
        consent: true,
        consentAt: new Date().toISOString(),
        source: input.source,
      }),
    });
    if (!response.ok) return { ok: false, error: PUBLIC_LEAD_FALLBACK };
    return { ok: true };
  } catch {
    return { ok: false, error: PUBLIC_LEAD_FALLBACK };
  }
}
