import { afterEach, describe, expect, it, vi } from "vitest";
import { handleContactSubmit } from "./contact";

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

function request(body: unknown = payload) {
  return new Request("https://aisurfer.surf/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("handleContactSubmit", () => {
  afterEach(() => {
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
});
