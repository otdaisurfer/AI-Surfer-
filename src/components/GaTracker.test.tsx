import { act, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import GaTracker from "./GaTracker";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("GaTracker", () => {
  const gtag = vi.fn();
  beforeEach(() => {
    gtag.mockClear();
    window.gtag = gtag;
  });
  afterEach(() => {
    delete window.gtag;
    document.body.innerHTML = "";
  });

  it("sends one page_view on load and forwards funnel events and CTA clicks to gtag", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/pricing"]}>
          <GaTracker />
          <a href="/wave-check" data-funnel-cta="hero-wave-check">Start</a>
        </MemoryRouter>,
      );
    });

    const pageViews = gtag.mock.calls.filter(([, name]) => name === "page_view");
    expect(pageViews).toHaveLength(1);
    expect(pageViews[0][2]).toMatchObject({ page_path: "/pricing" });

    window.dispatchEvent(new CustomEvent("ai-surfer:funnel", { detail: { event: "pricing_view" } }));
    expect(gtag).toHaveBeenCalledWith("event", "pricing_view", {});

    document.querySelector("a")?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    expect(gtag).toHaveBeenCalledWith("event", "funnel_cta_click", expect.objectContaining({ cta_id: "hero-wave-check" }));

    await act(async () => root.unmount());
  });

  it("tracks a checkout once under StrictMode and removes its listener on unmount", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => root.render(<StrictMode><MemoryRouter><GaTracker /></MemoryRouter></StrictMode>));
    const link = document.createElement("a");
    link.href = "https://buy.stripe.com/eVq4gzaVZ350cDg5JJ4gg0a";
    link.setAttribute("data-funnel-cta", "audit-checkout");
    document.body.append(link);
    // Cancel navigation after the document analytics handlers run.
    const preventNavigation = (event: Event) => event.preventDefault();
    window.addEventListener("click", preventNavigation);
    try {
      link.click();
      expect(gtag.mock.calls.filter(([, name]) => name === "page_view")).toHaveLength(1);
      expect(gtag.mock.calls.filter(([, name]) => name === "begin_checkout")).toHaveLength(1);
      expect(gtag.mock.calls.filter(([, name]) => name === "funnel_cta_click")).toHaveLength(1);
      await act(async () => root.unmount());
      link.click();
      expect(gtag.mock.calls.filter(([, name]) => name === "begin_checkout")).toHaveLength(1);
    } finally {
      window.removeEventListener("click", preventNavigation);
    }
  });
});
