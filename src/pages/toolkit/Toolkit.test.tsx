import { existsSync, readFileSync } from "node:fs";
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TOOLKIT_OFFERS, TOOLKIT_SECTIONS } from "./constants";
import Toolkit from "./Toolkit";
import ToolkitAccess from "./ToolkitAccess";


vi.mock("../../lib/supabase", () => ({ supabase: { auth: {
  getSession: async () => ({ data: { session: null }, error: null }),
  onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
} } }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function markup(node: ReactNode) {
  return renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);
}

afterEach(() => {
  document.head.querySelector('meta[name="robots"]')?.remove();
  document.body.innerHTML = "";
});

describe("AI Wave Check Toolkit page", () => {
  it("keeps the branded bundle PDF out of the public downloads folder", () => {
    expect(existsSync("public/downloads/AI-Wave-Check-Toolkit-and-Visibility-Report.pdf")).toBe(false);
    expect(existsSync("public/private-downloads/AI-Wave-Check-Toolkit-and-Visibility-Report.pdf")).toBe(false);
    expect(existsSync("public/images/aifin-toolkit-cover.jpg")).toBe(true);
  });

  it("shows the six sections, cover, and live Stripe payment links", () => {
    const html = markup(<Toolkit />);

    expect(html).toContain("AI Wave Check Toolkit &amp; AI Visibility Report");
    expect(html).toContain('src="/images/aifin-toolkit-cover.jpg"');
    for (const section of TOOLKIT_SECTIONS) {
      expect(html).toContain(section.title.replaceAll("&", "&amp;"));
    }
    for (const offer of TOOLKIT_OFFERS) {
      expect(html).toContain(`href="${offer.href}"`);
      expect(html).toContain(offer.cta);
    }
    expect(html).toContain('href="/wave-check"');
    expect(html).toContain("Both editions include the same guide and workspace. You only need one.");
    expect(html.indexOf('href="/support#purchase-help"')).toBeGreaterThan(0);
    expect(html.indexOf('href="/support#purchase-help"')).toBeLessThan(html.indexOf('href="https://buy.stripe.com/'));
    expect(html).not.toContain("notion.site");
    expect(html).not.toContain("<iframe");
  });
});

describe("toolkit delivery page", () => {
  it("keeps the paid PDF and workspace locked with recovery guidance", () => {
    const html = markup(<ToolkitAccess />);

    expect(html).toContain("Access your AI Wave Check Toolkit");
    expect(html).toContain('src="/images/aifin-toolkit-cover.jpg"');
    expect(html).not.toContain("/downloads/AI-Wave-Check-Toolkit-and-Visibility-Report.pdf");
    expect(html).not.toContain("/api/toolkit-pdf");
    expect(html).toContain("Checking your secure buyer access");
    expect(html).not.toContain("app.notion.com");
    expect(html).not.toContain("notion.site");
    expect(html).not.toContain("<iframe");
    expect(html).not.toContain("app.notion.com");
    expect(html).toContain("Request private workspace access");
    expect(html).toContain("You do not need to pay again.");
    expect(html).toContain("Download the PDF");
    expect(html).toContain("Duplicate your Notion workspace");
    expect(html).toContain("Take the first small wave");
    expect(html).toContain("$197 Lead Leak Review");
    expect(html).toContain('href="/#lead-leak-finder"');
    expect(html).toContain('href="mailto:oceantidedropservice@gmail.com"');
  });

  it("asks search engines not to index the delivery page", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(<MemoryRouter><ToolkitAccess /></MemoryRouter>);
    });

    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe("noindex, nofollow");

    await act(async () => root.unmount());
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
  });

  it("lets the published Notion site load inside the delivery page frame policy", () => {
    const headers = readFileSync("public/_headers", "utf8");
    const policies = headers.match(/Content-Security-Policy:[^\n]+/g) ?? [];

    expect(policies).toHaveLength(1);
    for (const policy of policies) {
      expect(policy).toMatch(/frame-src [^;]*https:\/\/fossil-carob-411\.notion\.site/);
    }
    expect(headers).not.toContain("app.notion.com");
  });

  it("sends one CSP that allows GA4 collect hosts and the Cloudflare beacon", () => {
    const headers = readFileSync("public/_headers", "utf8");
    const policies = headers.match(/Content-Security-Policy:[^\n]+/g) ?? [];
    expect(policies).toHaveLength(1);

    const policy = policies[0];
    if (!policy) throw new Error("Missing content security policy");
    const connect = policy.match(/connect-src [^;]+/)?.[0] ?? "";
    const script = policy.match(/script-src [^;]+/)?.[0] ?? "";

    expect(connect).toContain("https://*.google-analytics.com");
    expect(connect).toContain("https://*.analytics.google.com");
    expect(connect).toContain("https://*.googletagmanager.com");
    expect(connect).toContain("https://analytics.google.com");
    expect(connect).toContain("https://www.google.com");
    expect(connect).toContain("https://stats.g.doubleclick.net");
    expect(connect).toContain("https://cloudflareinsights.com");
    expect(script).toContain("https://static.cloudflareinsights.com");
  });
});
