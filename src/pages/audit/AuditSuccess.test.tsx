import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import AuditSuccess from "./AuditSuccess";

const render = (query: string) => renderToStaticMarkup(
  <MemoryRouter initialEntries={["/audit/success" + query]}>
    <AuditSuccess />
  </MemoryRouter>,
);

describe("Wave Audit checkout return — no unverified payment claim", () => {
  it("requires manual receipt verification on the existing hosted payment-link return", () => {
    const html = render("?payment_link=1&session_id=cs_synthetic_123");
    expect(html).toContain("verify your payment in Stripe before starting");
    expect(html).toContain("mailto:oceantidedropservice@gmail.com");
    expect(html).not.toContain("Continue to My Audit Intake");
    expect(html).not.toContain("Payment successful");
  });
  it("requires verification when no session ID is supplied", () => {
    const html = render("");
    expect(html).toContain("verify your payment in Stripe before starting");
    expect(html).toContain("Keep your Stripe receipt");
    expect(html).not.toContain("Continue to My Audit Intake");
  });
  it("treats whitespace-only session IDs as missing", () => {
    const html = render("?session_id=%20%20");
    expect(html).toContain("verify your payment in Stripe before starting");
    expect(html).not.toContain("Continue to My Audit Intake");
  });
  it("sends a direct checkout return to authenticated verification, not a paid confirmation", () => {
    const html = render("?session_id=cs_synthetic_456");
    expect(html).toContain("Sign in to verify your Stripe payment");
    expect(html).toContain('href="/audit/intake?session_id=cs_synthetic_456"');
    expect(html).not.toContain("Payment successful");
    expect(html).not.toContain("Email My Audit Details");
  });
});
