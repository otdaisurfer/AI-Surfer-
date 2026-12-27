// @vitest-environment jsdom
import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import Pricing from "./Pricing";

function renderPricing() {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(<Pricing />);
  });
  return { container, root };
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("launch revenue conversion path", () => {
  it("keeps the free check distinct from the paid audit and its existing checkout", () => {
    const { container, root } = renderPricing();
    const cards = [...container.querySelectorAll(".product-visual-card")];
    const names = cards.map((card) => card.querySelector("h3")?.textContent);
    expect(names).toContain("Free AI Wave Check");
    expect(names).toContain("AEO Wave Audit");
    expect(names).not.toContain("AEO + GEO Wave Audit");
    expect(names).not.toContain("AI Wave Audit");
    const audit = [...container.querySelectorAll("a")].find((a) => a.textContent?.trim() === "Get My Audit");
    expect(audit?.getAttribute("href")).toBe("https://buy.stripe.com/eVq4gzaVZ350cDg5JJ4gg0a");
    act(() => root.unmount());
  });

  it("links the Packages navigation target to the purchase and booking buttons", () => {
    const { container, root } = renderPricing();
    const buttons = container.querySelectorAll("#packages a[target='_blank']");
    expect(Array.from(buttons, (button) => button.getAttribute("href"))).toEqual([
      "https://buy.stripe.com/14AeVd0hl7lg5aO9ZZ4gg0z",
      "https://buy.stripe.com/eVq4gzaVZ350cDg5JJ4gg0a",
      "https://buy.stripe.com/aFa8wP7JN3500Uy1tt4gg0b",
      "https://calendly.com/oceantidedrop/ai-surfer-business-ai-consultation",
      "https://calendly.com/oceantidedrop/ai-surfer-business-ai-consultation",
    ]);
    act(() => root.unmount());
  });

  it("removes the retired membership checkout while preserving service prices", () => {
    const { container, root } = renderPricing();
    expect(container.querySelector('a[href="https://buy.stripe.com/cNi00j5BFcFAcDg7RR4gg03"]')).toBeNull();
    expect(container.textContent).not.toMatch(/\$17\s*\/\s*month/);
    for (const price of ["$67", "$97", "$497", "$1,997", "$3,997"]) expect(container.textContent).toContain(price);
    expect(container.textContent).toContain("AI Wave Check Toolkit");
    expect(container.textContent).not.toContain("Complete Edition");
    expect(container.querySelector('a[href="/services"]')).not.toBeNull();
    act(() => root.unmount());
  });

  it("routes high-ticket inquiries to the live strategy-call booking flow", () => {
    const { container, root } = renderPricing();
    const anchors = Array.from(container.querySelectorAll("a"));
    const strategyCalls = anchors.filter((a) => a.textContent?.includes("Book a Strategy Call"));
    const builder = strategyCalls[0];
    const tsunami = strategyCalls[1];
    const fallback = anchors.find((a) => a.getAttribute("href")?.startsWith("mailto:"));

    expect(builder?.getAttribute("href")).toBe("https://calendly.com/oceantidedrop/ai-surfer-business-ai-consultation");
    expect(tsunami?.getAttribute("href")).toBe("https://calendly.com/oceantidedrop/ai-surfer-business-ai-consultation");
    expect(fallback?.getAttribute("href")).toContain("oceantidedropservice@gmail.com");
    act(() => root.unmount());
  });

  it("emits privacy-safe funnel events for pricing, checkout, strategy calls, and the Wave Check", () => {
    const events: Array<{ name: string; detail: Record<string, unknown> }> = [];
    const listener = (event: Event) => {
      const custom = event as CustomEvent<Record<string, unknown>>;
      events.push({ name: custom.type, detail: custom.detail });
    };
    window.addEventListener("ai-surfer:funnel", listener);

    const { container, root } = renderPricing();
    const anchors = Array.from(container.querySelectorAll("a"));
    const starter = anchors.find((a) => a.textContent?.includes("Start My Build"));
    const builder = anchors.find((a) => a.textContent?.includes("Book a Strategy Call"));
    const waveCheck = anchors.find((a) => a.textContent?.includes("Start the free AI Wave Check"));

    act(() => starter?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })));
    act(() => builder?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })));
    act(() => waveCheck?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })));

    const payloads = events.map((event) => event.detail);
    expect(payloads).toContainEqual(expect.objectContaining({ event: "pricing_view" }));
    expect(payloads).toContainEqual(expect.objectContaining({ event: "offer_click", offer: "Wave Starter", price: 497 }));
    expect(payloads).toContainEqual(expect.objectContaining({ event: "checkout_start", offer: "Wave Starter", price: 497 }));
    expect(payloads).toContainEqual(expect.objectContaining({ event: "strategy_call_click", offer: "Wave Builder", price: 1997 }));
    expect(payloads).toContainEqual(expect.objectContaining({ event: "wave_check_start" }));

    for (const payload of payloads) {
      expect(payload).not.toHaveProperty("email");
      expect(payload).not.toHaveProperty("name");
      expect(payload).not.toHaveProperty("phone");
    }

    window.removeEventListener("ai-surfer:funnel", listener);
    act(() => root.unmount());
  });
});
