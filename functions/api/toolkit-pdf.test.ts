import { beforeEach, describe, expect, it, vi } from "vitest";
import { handleToolkitPdf } from "./toolkit-pdf";
import { handleToolkitSession } from "./toolkit-session";
import { resetToolkitPurchaseGuards } from "./toolkitPurchase";
import {
  TOOLKIT_BUNDLE_ASSET_PATH,
  TOOLKIT_PDF_ASSET_PATH,
  TOOLKIT_PDF_FILE_NAME,
} from "../../src/pages/toolkit/toolkitPdfAccess";

const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46]);
const secret = { STRIPE_SECRET_KEY: "sk_live_test_only" };
const toolkitLink = "https://buy.stripe.com/14AeVd0hl7lg5aO9ZZ4gg0z";

function assets() {
  return {
    fetch: vi.fn(async (input: Request | string) => {
      const url = new URL(typeof input === "string" ? input : input.url);
      expect([TOOLKIT_PDF_ASSET_PATH, TOOLKIT_BUNDLE_ASSET_PATH]).toContain(url.pathname);
      return new Response(pdf, {
        status: 200,
        headers: { "Content-Type": "application/pdf", "Content-Length": String(pdf.byteLength) },
      });
    }),
  };
}

function stripeSession(overrides: Record<string, unknown> = {}) {
  return {
    id: "cs_live_toolkit",
    object: "checkout.session",
    amount_total: 6700,
    currency: "usd",
    payment_status: "paid",
    status: "complete",
    payment_link: "plink_toolkit",
    line_items: {
      data: [{
        description: "AI Wave Check Toolkit",
        price: { unit_amount: 6700, currency: "usd", product: { name: "AI Wave Check Toolkit" } },
      }],
    },
    ...overrides,
  };
}

function fetchStripeFor(session: Record<string, unknown>, linkUrl = toolkitLink) {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("/v1/checkout/sessions/")) {
      return new Response(JSON.stringify(session), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    if (url.includes("/v1/payment_links/plink_toolkit")) {
      return new Response(JSON.stringify({ id: "plink_toolkit", url: linkUrl }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    throw new Error(`Unexpected Stripe URL ${url}`);
  });
}

describe("paid toolkit PDF download", () => {
  beforeEach(() => {
    resetToolkitPurchaseGuards();
  });

  it("refuses an unauthenticated request and a leftover token", async () => {
    const ASSETS = assets();
    const fetchStripe = vi.fn();
    const bare = await handleToolkitPdf(new Request("https://aisurfer.surf/api/toolkit-pdf?file=toolkit"), { ...secret, ASSETS }, fetchStripe);
    const token = await handleToolkitPdf(
      new Request("https://aisurfer.surf/api/toolkit-pdf?token=guess&file=toolkit"),
      { ...secret, ASSETS },
      fetchStripe,
    );
    const bundle = await handleToolkitPdf(new Request("https://aisurfer.surf/api/toolkit-pdf?file=bundle"), { ...secret, ASSETS }, fetchStripe);

    expect(bare.status).toBe(400);
    expect(token.status).toBe(404);
    expect(bundle.status).toBe(400);
    expect(bare.headers.get("Content-Type")).not.toBe("application/pdf");
    expect(token.headers.get("Content-Type")).not.toBe("application/pdf");
    expect(ASSETS.fetch).not.toHaveBeenCalled();
    expect(fetchStripe).not.toHaveBeenCalled();
  });

  it("does not return either PDF when Stripe verification is not configured", async () => {
    const ASSETS = assets();
    const response = await handleToolkitPdf(
      new Request("https://aisurfer.surf/api/toolkit-pdf?session_id=cs_live_toolkit&file=toolkit"),
      { ASSETS },
      vi.fn(),
    );
    const bundle = await handleToolkitPdf(
      new Request("https://aisurfer.surf/api/toolkit-pdf?session_id=cs_live_toolkit&file=bundle"),
      { ASSETS },
      vi.fn(),
    );

    expect(response.status).toBe(503);
    expect(bundle.status).toBe(503);
    expect(await response.text()).not.toContain("%PDF");
    expect(ASSETS.fetch).not.toHaveBeenCalled();
  });

  it("serves the toolkit PDF only after Stripe confirms a paid toolkit payment link", async () => {
    const ASSETS = assets();
    const response = await handleToolkitPdf(
      new Request("https://aisurfer.surf/api/toolkit-pdf?session_id=cs_live_toolkit&file=toolkit"),
      { ...secret, ASSETS },
      fetchStripeFor(stripeSession()),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/pdf");
    expect(response.headers.get("Content-Disposition")).toBe(`attachment; filename="${TOOLKIT_PDF_FILE_NAME}"`);
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(pdf);
    expect(ASSETS.fetch).toHaveBeenCalledOnce();
  });

  it("does not serve a PDF for an unpaid session or a paid audit", async () => {
    const ASSETS = assets();
    const unpaid = await handleToolkitPdf(
      new Request("https://aisurfer.surf/api/toolkit-pdf?session_id=cs_live_toolkit&file=toolkit"),
      { ...secret, ASSETS },
      fetchStripeFor(stripeSession({ payment_status: "unpaid", status: "open" })),
    );
    const audit = await handleToolkitPdf(
      new Request("https://aisurfer.surf/api/toolkit-pdf?session_id=cs_live_audit&file=bundle"),
      { ...secret, ASSETS },
      fetchStripeFor(stripeSession({
        id: "cs_live_audit",
        amount_total: 9700,
        line_items: {
          data: [{
            description: "AEO Wave Audit",
            price: { unit_amount: 9700, currency: "usd", product: { name: "AEO Wave Audit" } },
          }],
        },
      }), "https://buy.stripe.com/eVq4gzaVZ350cDg5JJ4gg0a"),
    );

    expect(unpaid.status).toBe(402);
    expect(audit.status).toBe(403);
    expect(unpaid.headers.get("Content-Type")).not.toBe("application/pdf");
    expect(audit.headers.get("Content-Type")).not.toBe("application/pdf");
    expect(ASSETS.fetch).not.toHaveBeenCalled();
  });

  it("does not unlock a PDF from a paid session whose line items merely say toolkit", async () => {
    const ASSETS = assets();
    const response = await handleToolkitPdf(
      new Request("https://aisurfer.surf/api/toolkit-pdf?session_id=cs_live_forged&file=bundle"),
      { ...secret, ASSETS },
      fetchStripeFor(stripeSession({
        id: "cs_live_forged",
        payment_link: null,
        line_items: {
          data: [{
            description: "Ocean Tide Drop AI - toolkit",
            price: { unit_amount: 6700, currency: "usd", product: { name: "Ocean Tide Drop AI - toolkit" } },
          }],
        },
      })),
    );

    expect(response.status).toBe(403);
    expect(response.headers.get("Content-Type")).not.toBe("application/pdf");
    expect(ASSETS.fetch).not.toHaveBeenCalled();
  });

  it("stops Stripe lookups from one client after the purchase-check limit", async () => {
    const fetchStripe = fetchStripeFor(stripeSession({ payment_status: "unpaid", status: "open" }));
    for (let index = 0; index < 20; index += 1) {
      const response = await handleToolkitSession(
        new Request(`https://aisurfer.surf/api/toolkit-session?session_id=cs_live_limit${index}`, {
          headers: { "CF-Connecting-IP": "203.0.113.8" },
        }),
        secret,
        fetchStripe,
      );
      expect(response.status).toBe(402);
    }
    const blocked = await handleToolkitSession(
      new Request("https://aisurfer.surf/api/toolkit-session?session_id=cs_live_limit20", {
        headers: { "CF-Connecting-IP": "203.0.113.8" },
      }),
      secret,
      fetchStripe,
    );
    expect(blocked.status).toBe(429);
    expect(fetchStripe).toHaveBeenCalledTimes(20);
  });

  it("reports an unauthenticated session check without claiming a purchase", async () => {
    const response = await handleToolkitSession(
      new Request("https://aisurfer.surf/api/toolkit-session"),
      secret,
      vi.fn(),
    );
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({ ok: false, verified: false });
  });
});
