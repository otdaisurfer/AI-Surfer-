import { afterEach, describe, expect, it, vi } from "vitest";
import { CONTACT_MAX_BODY_BYTES, CONTACT_RATE_LIMIT, handleContactSubmit, resetContactRateLimitsForTests } from "./contact";

const env = {
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "service-role",
  HUBSPOT_ACCESS_TOKEN: "hubspot-token",
};

const payload = {
  name: "Ava Shore",
  email: "Ava@Example.com",
  phone: "(843) 555-0100",
  business: "Shore Goods",
  message: "We miss calls after hours.",
  consent: true,
  consentAt: "2026-12-16T15:00:00.000Z",
  source: "contact",
};

function request(body: unknown = payload, headers: Record<string, string> = {}) {
  return new Request("https://aisurfer.surf/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("handleContactSubmit", () => {
  afterEach(() => {
    resetContactRateLimitsForTests();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("saves a consented contact through the AI Fin lead path", async () => {
    const save = vi.fn().mockResolvedValue({ id: "lead-1", hubspotStatus: "synced" });

    const response = await handleContactSubmit(request(), env, save);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "saved", id: "lead-1", source: "contact" });
    expect(save).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        name: "Ava Shore",
        email: "Ava@Example.com",
        company: "Shore Goods",
        consent: true,
        preferredContactMethod: "Phone (843) 555-0100",
      }),
      "hubspot-token",
      "contact",
    );
    expect(save.mock.calls[0][1].problem).toContain("We miss calls after hours.");
  });

  it("rejects a lead-leak summary that did not consent", async () => {
    const save = vi.fn();
    const response = await handleContactSubmit(request({ ...payload, source: "lead-leak-finder", consent: false }), env, save);
    expect(response.status).toBe(400);
    expect(save).not.toHaveBeenCalled();
  });

  it("returns an error when the existing lead save fails", async () => {
    const save = vi.fn().mockRejectedValue(new Error("save failed"));
    const response = await handleContactSubmit(request({ ...payload, phone: undefined, source: "lead-leak-finder" }), env, save);
    expect(response.status).toBe(502);
    expect(save.mock.calls[0][3]).toBe("lead-leak-finder");
  });

  it("rejects a browser origin that is not this site", async () => {
    const save = vi.fn();
    const response = await handleContactSubmit(request(payload, { origin: "https://attacker.example" }), env, save);
    expect(response.status).toBe(403);
    expect(save).not.toHaveBeenCalled();
  });

  it("accepts the production site, the Pages preview, and a configured extra origin", async () => {
    const save = vi.fn().mockResolvedValue({ id: "lead-1" });
    const origins = [
      "https://aisurfer.surf",
      "https://www.aisurfer.surf",
      "https://conversion-fixes.aisurferotd.pages.dev",
      "https://17a4a0f7.aisurferotd.pages.dev",
      "http://localhost:5173",
    ];

    for (const [index, origin] of origins.entries()) {
      const response = await handleContactSubmit(
        request(payload, { origin, "cf-connecting-ip": `203.0.113.${index + 1}` }),
        origin === "http://localhost:5173" ? { ...env, AI_FIN_ALLOWED_ORIGINS: "https://preview.example" } : env,
        save,
      );
      expect(response.status, origin).toBe(200);
    }

    const configured = await handleContactSubmit(
      request(payload, { origin: "https://preview.example", "cf-connecting-ip": "203.0.113.20" }),
      { ...env, AI_FIN_ALLOWED_ORIGINS: "https://preview.example" },
      save,
    );
    expect(configured.status).toBe(200);
    expect(save).toHaveBeenCalledTimes(origins.length + 1);
  });

  it("rejects an oversized content-length before saving", async () => {
    const save = vi.fn();
    const response = await handleContactSubmit(
      request("{}", { "content-length": String(CONTACT_MAX_BODY_BYTES + 1), "cf-connecting-ip": "203.0.113.30" }),
      env,
      save,
    );
    expect(response.status).toBe(413);
    expect(save).not.toHaveBeenCalled();
  });

  it("rejects a body larger than the cap when content-length is missing", async () => {
    const save = vi.fn();
    const chunk = new TextEncoder().encode("x".repeat(CONTACT_MAX_BODY_BYTES + 1));
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(chunk);
        controller.close();
      },
    });
    const oversized = new Request("https://aisurfer.surf/api/contact", {
      method: "POST",
      headers: { "cf-connecting-ip": "203.0.113.31" },
      body,
      duplex: "half",
    });

    const response = await handleContactSubmit(oversized, env, save);
    expect(response.status).toBe(413);
    expect(save).not.toHaveBeenCalled();
  });

  it("throttles repeated posts from the same IP", async () => {
    const save = vi.fn().mockResolvedValue({ id: "lead-1" });
    const headers = { "cf-connecting-ip": "203.0.113.40", origin: "https://aisurfer.surf" };

    for (let attempt = 0; attempt < CONTACT_RATE_LIMIT; attempt += 1) {
      const response = await handleContactSubmit(request(payload, headers), env, save);
      expect(response.status).toBe(200);
    }

    const limited = await handleContactSubmit(request(payload, headers), env, save);
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBeTruthy();
    expect(save).toHaveBeenCalledTimes(CONTACT_RATE_LIMIT);

    const otherIp = await handleContactSubmit(
      request(payload, { ...headers, "cf-connecting-ip": "203.0.113.41" }),
      env,
      save,
    );
    expect(otherIp.status).toBe(200);
  });
});
