import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { languages, type Language } from "../../features/languages/Language";
import { trackCheckout, trackFunnelLink } from "../../lib/funnelAnalytics";
import AuditCheckout from "./AuditCheckout";
import WaveAuditOffer from "./WaveAuditOffer";

const destination = "https://buy.stripe.com/eVq4gzaVZ350cDg5JJ4gg0a";

describe("Wave Audit offer", () => {
  it.each(Object.keys(languages) as Language[])("keeps one guest payment link in %s", language => {
    const html = renderToStaticMarkup(<WaveAuditOffer language={language} entry="report" />);
    const doc = new DOMParser().parseFromString(html, "text/html");
    const link = doc.querySelector("a");
    expect(doc.querySelectorAll("a")).toHaveLength(1);
    expect(doc.querySelector("article")?.lang).toBe(language);
    expect(link?.href).toBe(destination);
    expect(link?.target).toBe("_blank");
    expect(link?.rel).toContain("noreferrer");
    expect(link?.textContent).toContain("$97");
    expect(doc.body.textContent).toContain("AI Surfer Wave Audit");
  });

  it("provides a guest action without claiming payment", () => {
    const markup = renderToStaticMarkup(<AuditCheckout />);
    expect(markup).toContain('data-audit-entry="guest"');
    expect(markup).toContain("One-time payment");
    expect(markup).not.toMatch(/payment complete|is paid|session_id|submission_id/i);
  });

  it("uses only fixed sources and ignores scripted activations on the new offers", () => {
    const tag = vi.fn();
    vi.stubGlobal("gtag", tag);
    try {
      const link = document.createElement("a");
      link.href = destination;
      link.dataset.auditEntry = "score";
      link.addEventListener("click", trackFunnelLink);
      link.addEventListener("click", e => e.preventDefault());
      link.click();
      expect(tag).not.toHaveBeenCalled();
      trackCheckout(destination, "score");
      trackCheckout(destination, "an-email@example.com");
      expect(tag.mock.calls[0][2]).toMatchObject({ value: 97, currency: "USD", audit_entry: "score" });
      expect(tag.mock.calls[1][2]).not.toHaveProperty("audit_entry");
      expect(JSON.stringify(tag.mock.calls)).not.toContain("@");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
