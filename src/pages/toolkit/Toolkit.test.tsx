import { existsSync } from "node:fs";
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import { TOOLKIT_OFFERS, TOOLKIT_SECTIONS } from "./constants";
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
  it("serves the branded PDF and cover from the public folder", () => {
    expect(existsSync("public/downloads/AI-Wave-Check-Toolkit-and-Visibility-Report.pdf")).toBe(true);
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
  });
});

describe("toolkit delivery page", () => {
  it("gives the PDF, Notion duplicate note, start steps, and Lead Leak Finder next step", () => {
    const html = markup(<ToolkitAccess />);

    expect(html).toContain("Your AI Wave Check Toolkit is ready!");
    expect(html).toContain('src="/images/aifin-toolkit-cover.jpg"');
    expect(html).toMatch(/<a(?=[^>]*href="\/downloads\/AI-Wave-Check-Toolkit-and-Visibility-Report\.pdf")(?=[^>]*\sdownload)[^>]*>/);
    expect(html).toContain('href="https://app.notion.com/p/4353390315fe811e91e6f72e156959d3"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain("Duplicate");
    expect(html).toContain("Download the PDF");
    expect(html).toContain("Duplicate your Notion workspace");
    expect(html).toContain("Take the first small wave");
    expect(html).toContain("$197 Lead Leak Finder");
    expect(html).toContain('href="/#lead-leak-finder"');
    expect(html).toContain('href="mailto:oceantidedrop@gmail.com"');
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
});
