import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { translate } from "../../features/languages/copy";

const source = readFileSync(resolve(process.cwd(), "src/pages/home/SitesLanding.tsx"), "utf8");
const css = readFileSync(resolve(process.cwd(), "src/pages/home/SitesLanding.css"), "utf8");
const routes = readFileSync(resolve(process.cwd(), "src/RouterApp.tsx"), "utf8");

const nav = source.match(/<nav className="nav-shell beach-nav"[\s\S]*?<\/nav>/)?.[0] ?? "";

describe("beach homepage navigation", () => {
  it("retains every original destination and the Wave Check funnel event", () => {
    for (const value of [
      'href={campaignLinks[language].episodes}', 'href="#wave-check-steps"',
      'href="/pricing"', 'href="/blog/"', 't("Our Journey")', 't("Blog")',
      'href="/contact"', 'href="tel:8438704590"',
      'href={campaignLinks[language].wave}', 'data-funnel-cta="nav-wave-check"',
    ]) expect(nav).toContain(value);
  });

  it("uses verified app routes and leaves existing authentication gates intact", () => {
    for (const path of ["/products", "/toolkit", "/pricing", "/members", "/login"]) {
      expect(nav).toContain(`href="${path}"`);
      expect(routes).toContain(`path="${path}"`);
    }
    expect(routes).toContain('path="/members" element={<ProtectedRoute><MembersLayout /></ProtectedRoute>}');
    for (const path of ["/auth", "/account", "/purchases", "/toolkit-download"]) {
      expect(nav).not.toContain(`href="${path}"`);
    }
  });

  it("uses a label in five languages for the new links", () => {
    for (const key of ["Toolkit", "Surf HQ", "Sign in"]) {
      expect(nav).toContain(`t("${key}")`);
      for (const language of ["es", "fr", "pt-BR", "de"] as const) {
        const translated = translate(language, key);
        expect(translated.trim()).not.toBe("");
        expect(translated).not.toBe(key);
      }
    }
  });

  it("lays out real icon links on small screens with focus and reduced motion", () => {
    expect(nav.match(/aria-hidden="true"/g)).toHaveLength(8);
    expect(css).toContain(".sites-landing .beach-nav-button:focus-visible");
    expect(css).toContain("repeat(3, minmax(0, 1fr))");
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).toContain(".sites-landing .beach-nav-button:hover { transform: none; }");
  });
});
