import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { classifyCheckout } from "../supabase/functions/membership-webhook/checkoutEligibility";

const webhook = readFileSync("supabase/functions/membership-webhook/index.ts", "utf8");

describe("Wave Starter Stripe handoff", () => {
  it("records completed Wave Starter checkouts in payments for CRM handoff", () => {
    expect(webhook).toContain('const eligibility = classifyCheckout(session)');
    expect(webhook).toContain('if (eligibility === "wave-starter")');
    expect(webhook).toContain('.from("payments")');
    expect(webhook).toContain('product_slug: "wave-starter"');
    expect(webhook).toContain('crm_sync_status: "queued"');
    expect(webhook).toContain('stripe_checkout_session_id: session.id');
    expect(webhook).toContain('customer_name: session.customer_details?.name?.trim() || null');
    expect(webhook).toContain('business_website: checkoutCustomField(session, "website")');
    expect(webhook).toContain('build_goal: checkoutCustomField(session, "goal")');
    expect(webhook).toContain('...waveStarterCustomerContext(session)');
  });

  it("keeps membership checkout handling intact", () => {
    expect(webhook).toContain('eligibility === "membership"');
    expect(webhook).toContain('subscription.items.data[0].price.id === expected');
    expect(webhook).toContain("upsertCheckoutMembership");
  });
});

const starter = {
  status: "complete", payment_status: "paid", mode: "payment",
  amount_total: 49700, currency: "usd", metadata: { offer_slug: "wave-starter" },
};
it("accepts only the exact paid Wave Starter evidence", () => {
  expect(classifyCheckout(starter)).toBe("wave-starter");
  for (const invalid of [
    { status: "open" }, { payment_status: "unpaid" }, { amount_total: 49699 },
    { currency: "eur" }, { mode: "subscription" }, { metadata: {} },
  ]) expect(classifyCheckout({ ...starter, ...invalid })).toBe("ignore");
});
it("classifies paid recognized subscriptions without granting entitlement", () => {
  const membership = {
    ...starter, mode: "subscription", customer: "synthetic",
    metadata: { product_slug: "ai-surfer-membership", tier: "wave" },
  };
  expect(classifyCheckout(membership)).toBe("membership");
  expect(classifyCheckout({ ...membership, customer: null })).toBe("ignore");
  expect(classifyCheckout({ ...membership, payment_status: "unpaid" })).toBe("ignore");
  expect(classifyCheckout({ ...membership, metadata: { ...membership.metadata, tier: "free" } })).toBe("ignore");
});
