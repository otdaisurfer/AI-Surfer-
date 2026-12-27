import { existsSync, readFileSync } from "node:fs";
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import ToolkitDownload, {
  TOOLKIT_DOWNLOAD_HELP_EMAIL,
  TOOLKIT_DOWNLOAD_LEAD_LEAK_HREF,
} from "./ToolkitDownload";
import { TOOLKIT_PDF_ASSET_PATH, TOOLKIT_PDF_PUBLIC_PATH } from "./toolkitPdfAccess";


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

describe("AI Wave Check Toolkit download page", () => {
  it("keeps paid PDFs out of the static build", () => {
    expect(existsSync(`public${TOOLKIT_PDF_PUBLIC_PATH}`)).toBe(false);
    expect(existsSync(`public${TOOLKIT_PDF_ASSET_PATH}`)).toBe(false);
  });

  it("keeps the PDF locked until a checkout session is verified", () => {
    const html = markup(<ToolkitDownload />);

    expect(html).toContain("Access your AI Wave Check Toolkit");
    expect(html).toContain("You do not need to pay again.");
    expect(html).toContain("Checking your secure buyer access");
    expect(html).not.toContain("/api/toolkit-pdf");
    expect(html).not.toContain("token=");
    expect(html).not.toContain(`href="${TOOLKIT_PDF_PUBLIC_PATH}"`);
    expect(html).not.toContain(TOOLKIT_PDF_ASSET_PATH);
    expect(html).not.toMatch(/<a[^>]*download=/);
    expect(html).not.toContain("app.notion.com");
    expect(html).not.toContain("fossil-carob-411.notion.site");
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("Request private Notion access");
    expect(html).toContain("Your purchased workspace remains part of your order.");
    expect(html).toContain("Find your Wave Check result in the table on page 3.");
    expect(html).toContain("Try one of 12 prompts, 2 bonus prompts or 6 social templates.");
    expect(html).toContain("Use the 60-minute roadmap on page 5. See page 22 for the 5-touch follow-up sequence.");
    expect(html).toContain("$197 Lead Leak Review");
    expect(html).toContain("written findings");
    expect(html).toContain("30-minute video walkthrough");
    expect(html).toContain(`href="${TOOLKIT_DOWNLOAD_LEAD_LEAK_HREF}"`);
    expect(html).toContain("Need a hand?");
    expect(html).toContain(`href="${TOOLKIT_DOWNLOAD_HELP_EMAIL}"`);
  });

  it("asks search engines not to index the paid download page", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(<MemoryRouter><ToolkitDownload /></MemoryRouter>);
    });

    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe("noindex, nofollow");

    await act(async () => root.unmount());
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
  });

  it("stays off the public nav bar and sitemap", () => {
    const navbar = readFileSync("src/components/landing/Navbar.tsx", "utf8");
    const pageWrapper = readFileSync("src/components/PageWrapper.tsx", "utf8");
    const sitemap = readFileSync("public/sitemap.xml", "utf8");

    expect(navbar).not.toContain("/toolkit-download");
    expect(pageWrapper).not.toContain("/toolkit-download");
    expect(sitemap).not.toContain("toolkit-download");
  });
});
