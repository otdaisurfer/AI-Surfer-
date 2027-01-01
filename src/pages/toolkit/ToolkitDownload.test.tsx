import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import ToolkitDownload, {
  TOOLKIT_DOWNLOAD_HELP_EMAIL,
  TOOLKIT_DOWNLOAD_LEAD_LEAK_HREF,
  TOOLKIT_DOWNLOAD_NOTION_HREF,
  TOOLKIT_DOWNLOAD_PDF_HREF,
  TOOLKIT_DOWNLOAD_PDF_NAME,
} from "./ToolkitDownload";
import {
  TOOLKIT_PDF_ASSET_PATH,
  TOOLKIT_PDF_LEGACY_ASSET_PATH,
  TOOLKIT_PDF_LEGACY_PUBLIC_PATH,
  TOOLKIT_PDF_PUBLIC_PATH,
} from "./toolkitPdfAccess";

const TOOLKIT_PDF_SHA256 = "ce72e0c83ba011fae6c0733cee77e59990669a4170586a990384676ddbba4969";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function markup(node: ReactNode) {
  return renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);
}

afterEach(() => {
  document.head.querySelector('meta[name="robots"]')?.remove();
  document.body.innerHTML = "";
});

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

describe("AI Wave Check Toolkit download page", () => {
  it("bundles the exact 20-page toolkit PDF outside the public download URL", () => {
    expect(existsSync(`public${TOOLKIT_PDF_PUBLIC_PATH}`)).toBe(false);
    expect(existsSync(`public${TOOLKIT_PDF_LEGACY_PUBLIC_PATH}`)).toBe(false);
    expect(existsSync(`public${TOOLKIT_PDF_LEGACY_ASSET_PATH}`)).toBe(true);
    const path = `public${TOOLKIT_PDF_ASSET_PATH}`;
    expect(existsSync(path)).toBe(true);
    const bytes = readFileSync(path);
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(TOOLKIT_PDF_SHA256);
  });

  it("offers the PDF download, Notion toolkit, and $197 Lead Leak Finder review", () => {
    const html = markup(<ToolkitDownload />);

    expect(html).toContain("You&#x27;re in — here&#x27;s your AI Wave Check Toolkit");
    expect(html).toContain("No giant AI project required.");
    expect(html).toMatch(
      new RegExp(
        `<a(?=[^>]*href="${escapeRegExp(TOOLKIT_DOWNLOAD_PDF_HREF)}")(?=[^>]*download="${TOOLKIT_DOWNLOAD_PDF_NAME}")[^>]*>`,
      ),
    );
    expect(html).not.toContain(`href="${TOOLKIT_PDF_PUBLIC_PATH}"`);
    expect(html).not.toContain(TOOLKIT_PDF_LEGACY_PUBLIC_PATH);
    expect(html).not.toContain(TOOLKIT_PDF_ASSET_PATH);
    expect(html).toContain("Download the 20-Page Toolkit PDF");
    expect(html).toContain(`href="${TOOLKIT_DOWNLOAD_NOTION_HREF}"`);
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("Open the Notion Toolkit");
    expect(html).toContain("duplicate it into your own Notion workspace");
    expect(html).toContain("Match your Wave Check score to the routing table on page 2.");
    expect(html).toContain("Pick one of the 12 plug-and-play prompts or 6 AI Fin follow-up templates.");
    expect(html).toContain("Walk through the 60-minute implementation checklist.");
    expect(html).toContain("$197 Lead Leak Finder Hands-On Review");
    expect(html).toContain("written findings");
    expect(html).toContain("30-minute video walkthrough");
    expect(html).toContain(`href="${TOOLKIT_DOWNLOAD_LEAD_LEAK_HREF}"`);
    expect(html).toContain("Need a hand?");
    expect(html).toContain(`href="${TOOLKIT_DOWNLOAD_HELP_EMAIL}"`);
    expect(html).toContain("oceantidedropservice@gmail.com");
    expect(html).not.toContain("oceantidedropaisurf@gmail.com");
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
