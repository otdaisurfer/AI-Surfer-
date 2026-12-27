import { paidStarter } from "../../tests/starterFixture";
import { describe, expect, it, vi } from "vitest";
import { handleWaveStarterIntake } from "./wave-starter-intake";

const env = {
  STRIPE_SECRET_KEY: "sk_live_test_only",
  SUPABASE_URL: "https://mkgnyarwiscttobnytin.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "service-role-test",
  SUPABASE_ANON_KEY: "fixture",
};

function makeRequest(overrides: Record<string, unknown> = {}) {
  return new Request("https://aisurfer.surf/api/wave-starter-intake", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer fixture" },
    body: JSON.stringify({
      sessionId: "cs_live_paid123",
      contactName: "Taylor Reed",
      email: "taylor@example.com",
      businessName: "Harbor & Pine",
      website: "https://example.com",
      primaryGoal: "Stop losing qualified leads after hours.",
      biggestBottleneck: "Manual follow-up is inconsistent.",
      systemsUsed: ["Website", "Gmail", "HubSpot"],
      notes: "We want to start with lead follow-up.",
      ...overrides,
    }),
  });
}

function mockFetch() {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));

    if (url.hostname === "api.stripe.com" && url.pathname.startsWith("/v1/checkout/sessions/")) {
      return new Response(JSON.stringify(paidStarter("cs_live_paid123")), { status: 200, headers: { "Content-Type": "application/json" } });
    }

    if (url.pathname === "/auth/v1/user") {
      return Response.json({aud:"authenticated",is_anonymous:false,email:"taylor@example.com",
        id:"10000000-0000-4000-8000-000000000001",email_confirmed_at:"2026-01-01T00:00:00Z"});
    }
    expect(new Headers(init?.headers).get("Prefer")).toContain("resolution=ignore-duplicates");
    if (url.hostname === "mkgnyarwiscttobnytin.supabase.co" && url.pathname === "/rest/v1/wave_starter_intakes") {
      expect(init?.method).toBe("POST");
      expect(JSON.parse(String(init?.body))).toMatchObject({
        contact_name: "Taylor Reed",
        business_name: "Harbor & Pine",
        email: "taylor@example.com",
        status: "new",
      });
      return new Response(JSON.stringify([JSON.parse(String(init?.body))]), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (url.hostname === "mkgnyarwiscttobnytin.supabase.co" && url.pathname === "/rest/v1/ai_fin_onboarding") {
      expect(JSON.parse(String(init?.body))).toMatchObject({
        recommended_product: "Wave Starter",
        recommended_package: "Wave Starter",
        next_step_type: "intake_form",
        status: "routed",
        checkout_status: "ready",
      });
      return new Response(JSON.stringify([JSON.parse(String(init?.body))]), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      });
    }

    throw new Error(`Unexpected URL: ${url.toString()}`);
  });
}

describe("Wave Starter paid onboarding intake", () => {
  it("verifies payment and stores both kickoff intake and onboarding handoff", async () => {
    const fetchImpl = mockFetch();
    const response = await handleWaveStarterIntake(makeRequest(), env, fetchImpl);

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      ok: true,
      status: "received",
      nextStep: "team_handoff",
    });
    expect(fetchImpl).toHaveBeenCalledTimes(4);
  });

  it("requires the checkout email when Stripe provides one", async () => {
    const fetchImpl = mockFetch();
    const response = await handleWaveStarterIntake(
      makeRequest({ email: "different@example.com" }),
      env,
      fetchImpl,
    );

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      ok: false,
      error: "Use the same email address that was used for the Wave Starter payment.",
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("rejects incomplete intake data before touching Stripe", async () => {
    const fetchImpl = vi.fn();
    const response = await handleWaveStarterIntake(
      makeRequest({ primaryGoal: "" }),
      env,
      fetchImpl,
    );

    expect(response.status).toBe(400);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("reports a missing Stripe key without accepting the intake", async () => {
    const fetchImpl = vi.fn();
    const response = await handleWaveStarterIntake(makeRequest(), {
      SUPABASE_URL: env.SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY: env.SUPABASE_SERVICE_ROLE_KEY,
    }, fetchImpl);

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      ok: false,
      code: "not_configured",
      error: "Stripe verification is not configured.",
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("rejects an unpaid or wrong checkout", async () => {
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      if (url.hostname === "api.stripe.com") {
        return new Response(JSON.stringify({
          id: "cs_live_paid123",
          object: "checkout.session",
          amount_total: 49700,
          currency: "usd",
          payment_status: "unpaid",
          status: "open",
          customer_details: { email: "taylor@example.com" },
          metadata: { offer_slug: "wave-starter" },
        }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      throw new Error("Supabase should not be called");
    });

    const response = await handleWaveStarterIntake(makeRequest(), env, fetchImpl);
    expect(response.status).toBe(409);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});

describe("Wave Starter protected handoff", () => {
  it.each([
    ["test mode", {livemode:false}],
    ["other receipt", {id:"cs_live_other"}],
    ["wrong link", {payment_link:"plink_unrelated"}],
    ["missing email", {customer_details:null}],
    ["missing items", {line_items:null}],
    ["missing intent", {payment_intent:null}],
  ])("never writes on %s", async (_, changes) => {
    const transport=vi.fn(async()=>Response.json({...paidStarter("cs_live_paid123"),...changes}));
    const res=await handleWaveStarterIntake(makeRequest(),env,transport);
    expect(res.status).toBe(409);
    expect(transport).toHaveBeenCalledTimes(1);
  });

  it.each(["refunded","disputed","uncaptured","other intent","partial refund","wrong product","wrong price","multiple items","extra page","mismatched currency","quantity"])("rejects %s before auth",async problem=>{
    const s=paidStarter("cs_live_paid123");
    const charge=s.payment_intent.latest_charge;
    const item=s.line_items.data[0];
    switch(problem) {
      case "refunded": charge.refunded=true; break;
      case "disputed": charge.disputed=true; break;
      case "uncaptured": charge.captured=false; break;
      case "other intent": charge.payment_intent="pi_other"; break;
      case "partial refund": charge.amount_refunded=1; break;
      case "wrong product": item.price.product="prod_other"; break;
      case "wrong price": item.price.id="price_other"; break;
      case "multiple items": s.line_items.data.push(item); break;
      case "extra page": s.line_items.has_more=true; break;
      case "mismatched currency": charge.currency="eur"; break;
      case "quantity": item.quantity=2; break;
    }
    const transport=vi.fn(async()=>Response.json(s));
    expect((await handleWaveStarterIntake(makeRequest(),env,transport)).status).toBe(409);
    expect(transport).toHaveBeenCalledTimes(1);
  });

  it.each(["signed out","unconfirmed","wrong account"])("rejects a %s user without a DB write",async scenario=>{
    const req=makeRequest();
    if (scenario==="signed out") req.headers.delete("Authorization");
    const paths:string[]=[];
    const res=await handleWaveStarterIntake(req,env,async input=>{
      const url=new URL(String(input));paths.push(url.pathname);
      if(url.hostname==="api.stripe.com")return Response.json(paidStarter("cs_live_paid123"));
      return Response.json({aud:"authenticated",id:"10000000-0000-4000-8000-000000000001",is_anonymous:false,
        email:scenario==="wrong account"?"someone@example.com":"taylor@example.com",
        email_confirmed_at:scenario==="unconfirmed"?null:"2026-01-01T00:00:00Z"});
    });
    expect(res.status).toBe(403);
    expect(paths.some(p=>p.startsWith("/rest/"))).toBe(false);
  });

  it("repairs an interrupted handoff once and preserves original intake on changed retries",async()=>{
    const records=new Map<string,unknown>();
    let interrupt=true;
    const transport:typeof fetch=async(input,init)=>{
      const url=new URL(String(input));
      if(url.hostname==="api.stripe.com"){
        expect(url.searchParams.getAll("expand[]")).toEqual(["line_items","payment_intent.latest_charge"]);
        return Response.json(paidStarter("cs_live_paid123"));
      }
      if(url.pathname==="/auth/v1/user") return Response.json({aud:"authenticated",email:"taylor@example.com",
        id:"10000000-0000-4000-8000-000000000001",email_confirmed_at:"2026-01-01T00:00:00Z",is_anonymous:false});
      if(init?.method==="POST"){
        expect(new Headers(init.headers).get("Prefer")).toContain("resolution=ignore-duplicates");
        if(interrupt && url.pathname.endsWith("/ai_fin_onboarding")){
          interrupt=false;return new Response(null,{status:503});
        }
        if(records.has(url.pathname))return Response.json([]);
        const body=JSON.parse(String(init.body));records.set(url.pathname,body);return Response.json([body]);
      }
      return Response.json([records.get(url.pathname)]);
    };
    const run=async (changes={})=>(await handleWaveStarterIntake(makeRequest(changes),env,transport)).status;
    expect(await run()).toBe(503);
    expect(records.size).toBe(1);
    expect(await run()).toBe(201);
    expect(await run()).toBe(201);
    expect(await run({businessName:"Overwrite attempt"})).toBe(503);
    expect(records.size).toBe(2);
    expect(records.get("/rest/v1/wave_starter_intakes")).toMatchObject({business_name:"Harbor & Pine"});
  });
});
