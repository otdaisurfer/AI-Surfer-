import { existsSync, readFileSync } from "node:fs";
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import { TOOLKIT_NOTION_EMBED_SRC, TOOLKIT_NOTION_HREF, TOOLKIT_OFFERS, TOOLKIT_SECTIONS } from "./constants";
import Toolkit from "./Toolkit";
import ToolkitAccess from "./ToolkitAccess";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function markup(node: ReactNode) {
  return renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);
}

afterEach(() => {
  document.head.querySelector('meta[name="robots"]')?.remove();
  document.body.innerHTML = "";
});

describe("AI Wave Check Toolkit page", () => {
  it("keeps the paid toolkit PDFs out of the public downloads folder", () => {
    expect(existsSync("public/downloads/AI-Wave-Check-Toolkit-and-Visibility-Report.pdf")).toBe(false);
    expect(existsSync("public/downloads/AI-Wave-Check-Toolkit.pdf")).toBe(false);
    expect(existsSync("public/private-downloads/AI-Wave-Check-Toolkit.pdf")).toBe(true);
    expect(existsSync("public/private-downloads/AI-Wave-Check-Toolkit-and-Visibility-Report.pdf")).toBe(true);
    expect(existsSync("public/images/aifin-toolkit-cover.jpg")).toBe(true);
  });

  it("shows the six sections, cover, and live Stripe payment links", () => {
    const html = markup(<Toolkit />);

    expect(html).toContain("AI Wave Check Toolkit");
    expect(html).toContain("$67");
    expect(html).not.toContain("Complete Edition");
    expect(html).not.toContain("$97 Complete");
    expect(html).toContain("20-page");
    expect(html).toContain('src="/images/aifin-toolkit-cover.jpg"');
    for (const section of TOOLKIT_SECTIONS) {
      expect(html).toContain(section.title.replaceAll("&", "&amp;"));
    }
    for (const offer of TOOLKIT_OFFERS) {
      expect(html).toContain(`href="${offer.href}"`);
      expect(html).toContain(offer.cta);
    }
    expect(html).toContain('href="/wave-check"');
    expect(html).toContain("$97 AEO Wave Audit");
    expect(html).not.toContain(TOOLKIT_NOTION_EMBED_SRC);
    expect(html).not.toContain("<iframe");
  });
});

describe("toolkit delivery page", () => {
  it("gives the PDF, Notion duplicate note, start steps, and Lead Leak Finder next step", () => {
    const html = markup(<ToolkitAccess />);

    expect(html).toContain("Your AI Wave Check Toolkit is ready!");
    expect(html).toContain('src="/images/aifin-toolkit-cover.jpg"');
    expect(html).toMatch(/<a(?=[^>]*href="\/api\/toolkit-pdf\?token=[^"]+")(?=[^>]*download="AI-Wave-Check-Toolkit.pdf")[^>]*>/);
    expect(html).not.toContain("/downloads/AI-Wave-Check-Toolkit-and-Visibility-Report.pdf");
    expect(html).toContain(`href="${TOOLKIT_NOTION_HREF}"`);
    expect(html).toContain(`src="${TOOLKIT_NOTION_EMBED_SRC}"`);
    expect(html).toContain('title="AI Wave Check Toolkit Notion Workspace"');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('allowFullScreen=""');
    expect(html).toContain("border-0");
    expect(html).toContain('width="100%"');
    expect(html).toContain('height="600"');
    expect(html).not.toContain("app.notion.com");
    expect(html).toContain('target="_blank"');
    expect(html).toContain("Duplicate");
    expect(html).toContain("Download the PDF");
    expect(html).toContain("Duplicate your Notion workspace");
    expect(html).toContain("Take the first small wave");
    expect(html).toContain("$197 Lead Leak Finder");
    expect(html).toContain('href="https://buy.stripe.com/cNi4gz1lp9to46K2xx4gg0c"');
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
