import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { languages, type Language } from "../../features/languages/Language";
import { trackCheckout, trackFunnelLink } from "../../lib/funnelAnalytics";
import AuditCheckout from "./AuditCheckout";
import WaveAuditOffer from "./WaveAuditOffer";

const destination = "https://buy.stripe.com/eVq4gzaVZ350cDg5JJ4gg0a";
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
describe("Wave Audit guest checkout (no live Stripe or analytics calls)", () => {
  it.each((Object.keys(languages) as Language[]).flatMap(language => (["guest", "report", "score"] as const).map(entry => [language, entry] as const)))("keeps one deliberate $97 payment link in %s (%s)", (language, entry) => {
    const html = renderToStaticMarkup(<WaveAuditOffer language={language} entry={entry} />);
    const doc = new DOMParser().parseFromString(html, "text/html");
    const link = doc.querySelector<HTMLAnchorElement>("a[data-audit-entry]");
    expect(doc.querySelectorAll("a")).toHaveLength(2);
    expect(doc.querySelectorAll('a[href^="https://buy.stripe.com/"]')).toHaveLength(1);
    expect(doc.querySelector('a[href="/support#purchase-help"]')?.textContent?.trim()).toBeTruthy();
    expect(doc.querySelector("article")?.lang).toBe(language);
    expect(link?.href).toBe(destination);
    expect(link?.target).toBe("_blank");
    expect(link?.rel).toContain("noreferrer");
    expect(link?.textContent).toContain("$97");
    expect(doc.body.textContent).toContain("AI Surfer Wave Audit");
  });
  it("renders a guest action without claiming payment", () => {
    const markup = renderToStaticMarkup(<AuditCheckout />);
    expect(markup).toContain('data-audit-entry="guest"');
    expect(markup).toContain("One-time payment");
    expect(markup).not.toMatch(/payment complete|is paid|session_id|submission_id/i);
  });
  it("never records checkout on mount, even after the previous redirect timeout", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const tag = vi.fn(); vi.stubGlobal("gtag", tag);
    vi.useFakeTimers();
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const locationBefore = window.location.href;
    try {
      await act(async () => root.render(<AuditCheckout />));
      await act(async () => { vi.advanceTimersByTime(2000); });
      expect(window.location.href).toBe(locationBefore);
      expect(tag).not.toHaveBeenCalled();
      expect(container.querySelector<HTMLAnchorElement>("a[data-audit-entry]")?.href).toBe(destination);
    } finally {
      await act(async () => root.unmount());
      container.remove();
    }
  });
  it("ignores a scripted tagged activation; trusted activation records one historical GA4 item", () => {
    const tag = vi.fn(); vi.stubGlobal("gtag", tag);
    const link = document.createElement("a");
    link.href = destination; link.dataset.auditEntry = "guest";
    link.addEventListener("click", trackFunnelLink);
    link.addEventListener("click", event => event.preventDefault());
    link.click();
    expect(tag).not.toHaveBeenCalled();
    // Event-shaped fixture tests handler behavior; physical-device trusted click is still a hosted gate.
    trackFunnelLink({ target: link, defaultPrevented: false, isTrusted: true } as unknown as MouseEvent);
    expect(tag).toHaveBeenCalledTimes(1);
    expect(tag.mock.calls[0][2]).toMatchObject({
      send_to: "G-GVHNNP6Q6C", value: 97, currency: "USD", audit_entry: "guest",
      items: [{ item_name: "AEO Wave Audit", price: 97, quantity: 1 }],
    });
  });
  it("does not leak arbitrary entry data and preserves checkout callback behavior", () => {
    const tag = vi.fn(); vi.stubGlobal("gtag", tag); const callback = vi.fn();
    trackCheckout(destination, callback, "untrusted@example.invalid");
    expect(tag).toHaveBeenCalledTimes(1);
    expect(tag.mock.calls[0][2]).toMatchObject({ event_callback: callback, event_timeout: 400 });
    expect(tag.mock.calls[0][2]).not.toHaveProperty("audit_entry");
    trackCheckout(destination, "score");
    expect(tag.mock.calls[1][2]).toMatchObject({ audit_entry: "score" });
    expect(JSON.stringify(tag.mock.calls)).not.toContain("@");
  });
});
