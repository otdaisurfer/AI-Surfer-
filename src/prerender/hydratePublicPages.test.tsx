import { act, StrictMode } from "react";
import { flushSync } from "react-dom";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import RouterApp from "../RouterApp";
import { renderPublicPage } from "./renderPublicPage";

const pages = ["/", "/services", "/pricing", "/wave-check", "/products", "/about", "/aeo-wave-audit", "/contact", "/support", "/privacy", "/terms", "/toolkit"];

function app() {
  return (
    <StrictMode>
      <BrowserRouter>
        <AuthProvider>
          <RouterApp />
        </AuthProvider>
      </BrowserRouter>
    </StrictMode>
  );
}

function textOf(html: string) {
  const host = document.createElement("div");
  host.innerHTML = html;
  return (host.textContent ?? "").replace(/\s+/g, " ").trim();
}

describe("prerendered public pages", () => {
  const roots: Root[] = [];

  afterEach(() => {
    for (const root of roots.splice(0)) root.unmount();
    document.body.replaceChildren();
    window.history.pushState({}, "", "/");
  });

  it("matches the interactive client render and keeps the homepage clickable", async () => {
    const clientText = new Map<string, string>();

    for (const pathname of pages) {
      window.history.pushState({}, "", pathname);
      const host = document.createElement("div");
      document.body.appendChild(host);
      const root = createRoot(host);
      roots.push(root);
      flushSync(() => {
        root.render(app());
      });
      clientText.set(pathname, (host.textContent ?? "").replace(/\s+/g, " ").trim());
      if (pathname === "/") {
        const button = host.querySelector<HTMLButtonElement>("button.lead-leak-cta");
        expect(button).not.toBeNull();
        await act(async () => {
          button?.click();
        });
        expect(host.textContent).toContain("Where do most new leads come from?");
      }
      await act(async () => {
        root.unmount();
      });
      host.remove();
    }

    for (const pathname of pages) {
      const rendered = renderPublicPage(pathname);
      expect(rendered.body).not.toContain('rel="preload"');
      expect(rendered.body).not.toContain("Loading page");
      expect(textOf(rendered.body)).toBe(clientText.get(pathname));
    }
  }, 60_000);

  it("hydrates the homepage without warnings", async () => {
    const rendered = renderPublicPage("/");
    expect(rendered.body).toContain("What is AEO (Answer Engine Optimization)?");
    const host = document.createElement("div");
    host.innerHTML = rendered.body;
    document.body.appendChild(host);
    window.history.pushState({}, "", "/");
    const errors: string[] = [];
    const original = console.error;
    console.error = (...args: unknown[]) => {
      errors.push(args.map((item) => String(item)).join(" "));
    };
    let root: Root | undefined;
    try {
      await act(async () => {
        root = hydrateRoot(host, app());
      });
    } finally {
      console.error = original;
      if (root) {
        await act(async () => {
          root?.unmount();
        });
      }
    }
    expect(errors.filter((message) => /hydrat|did not match|server rendered/i.test(message))).toEqual([]);
  });
});