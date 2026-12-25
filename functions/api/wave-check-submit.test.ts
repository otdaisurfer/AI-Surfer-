import { afterEach, describe, expect, it, vi } from "vitest";
import { handleWaveCheckSubmit as actualHandle } from "./wave-check-submit";
const handleWaveCheckSubmit = (...args: Parameters<typeof actualHandle>) =>
  actualHandle(args[0], args[1], args[2], args[3], args[4], args[5],
    { url: "https://mkgnyarwiscttobnytin.supabase.co", serviceRoleKey: "fixture-server-key" });

const submission = {
  submission_id: "123e4567-e89b-42d3-a456-426614174000",
  email: "Surfer@Example.com",
  answers: { businessType: "service" },
  score: 93,
  top_category: "Lead & Sales Follow-Up",
  opportunities: ["Follow up faster"],
  recommended_agent: "Sales Rider",
  confidence_label: "High opportunity",
  source: "wave-audit" as const,
  report_version: 1,
};

function request() {
  return new Request("https://example.test/api/wave-check-submit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(submission),
  });
}

describe("handleWaveCheckSubmit", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("authenticates the Supabase REST request with the explicit server credential fixture", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);

    const response = await handleWaveCheckSubmit(request());

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(await response.json()).toMatchObject({
      status: "saved",
      hubspotStatus: "not_configured",
    });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Record<string, string>;
    expect(headers.apikey).toBe("fixture-server-key");
    expect(headers.Authorization).toBe(`Bearer ${headers.apikey}`);
  });

  it("creates a normalized HubSpot lead after Supabase confirms the save", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 201 }))
      .mockResolvedValueOnce(Response.json({ results: [] }))
      .mockResolvedValueOnce(Response.json({ id: "123" }, { status: 201 }))
      .mockResolvedValueOnce(Response.json({ id: "note-123" }, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);

    const response = await handleWaveCheckSubmit(request(), "hubspot-token");

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      status: "saved",
      hubspotStatus: "synced",
    });
    expect(fetchMock).toHaveBeenCalledTimes(4);

    const [searchUrl, searchInit] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(searchUrl).toBe("https://api.hubapi.com/crm/v3/objects/contacts/search");
    expect(searchInit.headers).toMatchObject({ Authorization: "Bearer hubspot-token" });

    const [createUrl, createInit] = fetchMock.mock.calls[2] as [string, RequestInit];
    expect(createUrl).toBe("https://api.hubapi.com/crm/v3/objects/contacts");
    expect(JSON.parse(String(createInit.body))).toEqual({
      properties: {
        email: "surfer@example.com",
        lifecyclestage: "lead",
      },
    });

    const [noteUrl, noteInit] = fetchMock.mock.calls[3] as [string, RequestInit];
    expect(noteUrl).toBe("https://api.hubapi.com/crm/v3/objects/notes");
    const noteBody = JSON.parse(String(noteInit.body));
    expect(noteBody.properties.hs_note_body).toContain("Score: 93/100 (High opportunity)");
    expect(noteBody.properties.hs_note_body).toContain("Biggest Wave: Lead & Sales Follow-Up");
    expect(noteBody.properties.hs_note_body).toContain("Recommended Agent: Sales Rider");
    expect(noteBody.properties.hs_note_body).toContain(submission.submission_id);
    expect(noteBody.associations[0].to.id).toBe("123");
    expect(noteBody.associations[0].types[0].associationTypeId).toBe(202);
  });

  it("does not duplicate an existing HubSpot contact", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 201 }))
      .mockResolvedValueOnce(Response.json({ results: [{ id: "existing-contact" }] }))
      .mockResolvedValueOnce(Response.json({ id: "note-existing" }, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);

    const response = await handleWaveCheckSubmit(request(), "hubspot-token");

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ hubspotStatus: "synced" });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    const [noteUrl] = fetchMock.mock.calls[2] as [string, RequestInit];
    expect(noteUrl).toBe("https://api.hubapi.com/crm/v3/objects/notes");
  });

  it("keeps the customer report available when HubSpot is temporarily unavailable", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 201 }))
      .mockResolvedValueOnce(new Response("temporary failure", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);

    const response = await handleWaveCheckSubmit(request(), "hubspot-token");

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      status: "saved",
      hubspotStatus: "failed",
    });
  });

  it("releases the customer report when HubSpot stalls past the timeout", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 201 }))
      .mockImplementationOnce((_url: string, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")), { once: true });
      }));
    vi.stubGlobal("fetch", fetchMock);

    const response = await handleWaveCheckSubmit(request(), "hubspot-token", 5);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      status: "saved",
      hubspotStatus: "failed",
    });
  });

  it("blocks a rate-limited client before Supabase or HubSpot writes", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const limiter = vi.fn().mockResolvedValue(false);

    const response = await handleWaveCheckSubmit(request(), "hubspot-token", 3000, limiter);

    expect(response.status).toBe(429);
    expect(await response.json()).toMatchObject({ error: "Too many Wave Check submissions. Please try again shortly." });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("queues CRM work even when the Pages runtime has no HubSpot token", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response(null, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    const backgroundHandoff = vi.fn();

    const response = await handleWaveCheckSubmit(
      request(),
      undefined,
      3000,
      undefined,
      backgroundHandoff,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      status: "saved",
      hubspotStatus: "queued",
    });
    expect(backgroundHandoff).toHaveBeenCalledWith(
      "surfer@example.com",
      submission.submission_id,
      expect.objectContaining({
        score: 93,
        topCategory: "Lead & Sales Follow-Up",
      }),
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("queues HubSpot work off the customer response path when a background handoff is provided", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response(null, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    const backgroundHandoff = vi.fn();

    const response = await handleWaveCheckSubmit(
      request(),
      "hubspot-token",
      3000,
      undefined,
      backgroundHandoff,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      status: "saved",
      hubspotStatus: "queued",
    });
    expect(backgroundHandoff).toHaveBeenCalledWith(
      "surfer@example.com",
      submission.submission_id,
      expect.objectContaining({
        score: 93,
        topCategory: "Lead & Sales Follow-Up",
        recommendedAgent: "Sales Rider",
      }),
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

});

describe("Zapier drip handoff", () => {
  const hookUrl = "https://hooks.example.test/wave-check";

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function zapierCalls(fetchMock: ReturnType<typeof vi.fn>) {
    return fetchMock.mock.calls.filter(([url]) => url === hookUrl);
  }

  it("posts the saved lead to the Zapier hook after HubSpot handling", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    const pending: Promise<unknown>[] = [];

    const response = await handleWaveCheckSubmit(
      request(), undefined, 3000, undefined, undefined,
      { hookUrl, waitUntil: (p) => { pending.push(p); } },
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "saved" });
    await Promise.all(pending);
    expect(pending).toHaveLength(1);

    const calls = zapierCalls(fetchMock);
    expect(calls).toHaveLength(1);
    const [, init] = calls[0] as [string, RequestInit];
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toMatchObject({
      email: "surfer@example.com",
      first_name: null,
      business_name: null,
      submission_id: submission.submission_id,
      score: 93,
      top_category: "Lead & Sales Follow-Up",
      opportunities: ["Follow up faster"],
      recommended_agent: "Sales Rider",
      confidence_label: "High opportunity",
      answers: { businessType: "service" },
    });
    // Zapier is called after the Supabase save.
    expect(fetchMock.mock.calls.findIndex(([url]) => url === hookUrl)).toBeGreaterThan(0);
  });

  it("skips the Zapier call when the hook URL is not configured", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    const waitUntil = vi.fn();

    const response = await handleWaveCheckSubmit(
      request(), undefined, 3000, undefined, undefined,
      { hookUrl: "  ", waitUntil },
    );

    expect(response.status).toBe(200);
    expect(waitUntil).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not re-send a duplicate submission to Zapier", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ code: "23505" }), { status: 409 }))
      .mockResolvedValueOnce(Response.json([{ submission_id: submission.submission_id, email: "surfer@example.com" }]));
    vi.stubGlobal("fetch", fetchMock);
    const waitUntil = vi.fn();

    const response = await handleWaveCheckSubmit(
      request(), undefined, 3000, undefined, undefined,
      { hookUrl, waitUntil },
    );

    expect(response.status).toBe(200);
    expect(waitUntil).not.toHaveBeenCalled();
    expect(zapierCalls(fetchMock)).toHaveLength(0);
  });

  it("still returns the saved response when the Zapier hook errors", async () => {
    const fetchMock = vi.fn().mockImplementation((url: string) =>
      url === hookUrl
        ? Promise.reject(new Error("network down"))
        : Promise.resolve(new Response(null, { status: 201 })),
    );
    vi.stubGlobal("fetch", fetchMock);
    const pending: Promise<unknown>[] = [];
    vi.spyOn(console, "error").mockImplementation(() => {});

    const response = await handleWaveCheckSubmit(
      request(), undefined, 3000, undefined, undefined,
      { hookUrl, waitUntil: (p) => { pending.push(p); } },
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "saved" });
    await expect(Promise.all(pending)).resolves.toEqual([false]);
  });

  it("does not call Zapier when the Supabase save fails", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("boom", { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);
    const waitUntil = vi.fn();
    vi.spyOn(console, "error").mockImplementation(() => {});

    const response = await handleWaveCheckSubmit(
      request(), undefined, 3000, undefined, undefined,
      { hookUrl, waitUntil },
    );

    expect(response.status).toBe(502);
    expect(waitUntil).not.toHaveBeenCalled();
  });
});
