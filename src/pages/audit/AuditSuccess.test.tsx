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

describe("Wave Audit draft and verified intake separation", () => {
  const address = "oceantidedropservice@gmail.com";
  const subject = "AI Surfer Wave Audit intake";
  const body = "Business name:\nWebsite (if available):\nMain goal for the audit:\n";

  it.each([
    "",
    "?session_id=",
    "?session_id=%20%20",
    "?payment_link=1",
    "?payment_link=1&session_id=cs_test_private",
    "?payment_link=0&payment_link=1&session_id=cs_test_private",
    "?payment_link=%201%20&session_id=cs_test_private",
    "?session_id=cs_test_private&session_id=cs_test_second",
  ])("offers matching drafts and manual verification for %s", (query) => {
    const html = render(query + (query ? "&" : "?") + "email=private%40example.invalid&paid=true");
    const doc = new DOMParser().parseFromString(html, "text/html");
    const links = Array.from(doc.querySelectorAll("a"));
    expect(links).toHaveLength(3);
    const [mail, gmail, plain] = links;

    expect(mail.textContent).toBe("Email My Audit Details");
    expect(mail.getAttribute("href")).toBe(
      `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
    );
    expect(plain.getAttribute("href")).toBe(`mailto:${address}`);
    expect(plain.textContent).toBe(address);
    expect(gmail.textContent).toBe("open Gmail");
    expect(gmail.target).toBe("_blank");
    expect(gmail.relList.contains("noopener")).toBe(true);
    expect(gmail.relList.contains("noreferrer")).toBe(true);
    const expected = new URLSearchParams({ view: "cm", fs: "1", to: address, su: subject, body });
    expect(gmail.getAttribute("href")).toBe(`https://mail.google.com/mail/?${expected}`);

    expect(html).toContain("verify your payment in Stripe before starting");
    expect(html).toContain("Keep your Stripe receipt");
    expect(html).toContain("Do not pay again");
    expect(html).toContain("opens a draft");
    expect(html).toContain("press Send");
    expect(html).not.toMatch(/cs_test_|example\.invalid|payment successful|payment verified|audit is paid|\/audit\/intake|buy\.stripe\.com/i);
    expect(doc.querySelector("form, iframe, script")).toBeNull();
  });

  it("forwards only the trimmed, encoded session to sign-in verification", () => {
    const html = render("?session_id=%20cs_test_A%2BB%2F%26x%3D1%20&paid=true&email=private%40example.invalid");
    const doc = new DOMParser().parseFromString(html, "text/html");
    expect(Array.from(doc.querySelectorAll("a"), a => a.getAttribute("href"))).toEqual([
      "/audit/intake?session_id=cs_test_A%2BB%2F%26x%3D1",
    ]);
    expect(html).toContain("Sign in to verify your Stripe payment");
    expect(html).not.toMatch(/mailto:|mail\.google\.com|example\.invalid|payment successful|payment verified|buy\.stripe\.com/i);
  });
});
