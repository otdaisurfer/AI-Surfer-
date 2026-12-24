import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import FullWaveReport from "./FullWaveReport";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function reportElement(
  saveStatus: "saving" | "saved" | "uncertain" = "saved",
  onRetrySave?: () => void,
) {
  return (
    <MemoryRouter>
      <FullWaveReport
        email="surfer@example.com"
        submissionId="5ed95f2f-1321-4aa8-bc88-f8f952cc6975"
        saveStatus={saveStatus}
        onRetrySave={onRetrySave ?? (() => undefined)}
        answers={{
          businessType: "ecommerce",
          teamSize: "solo",
          timeDrain: "multiple",
          lostOpportunity: "leads",
          aiPriority: "sales",
        }}
        result={{
          score: 99,
          revenueLeaks: [],
          topCategory: "Lead & Sales Follow-Up",
          opportunities: ["Faster response", "Consistent follow-up"],
          recommendedAgent: "Sales Rider",
          confidenceLabel: "High opportunity",
        }}
      />
    </MemoryRouter>
  );
}

function renderReport() {
  return renderToString(reportElement());
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("FullWaveReport", () => {
  it("renders the unlocked report and portable report controls", () => {
    const html = renderReport();

    expect(html).toContain("Your Full AI Wave Report");
    expect(html).toContain("30-Day Wave Plan");
    expect(html).toContain("Copy Report");
    expect(html).toContain("Download Report");
    expect(html).toContain("Saved securely");
    expect(html).not.toContain("on the way");
  });

  it("offers the optional $97 audit before the existing implementation packages", () => {
    const html = renderReport();

    expect(html).toContain("Catch Your Next Wave");
    expect(html).toContain("Want hands-on implementation?");
    expect(html).toContain("Wave Starter");
    expect(html).toContain("$497");
    expect(html).toContain("Wave Builder");
    expect(html).toContain("$1,997");
    expect(html).toContain("Tsunami Growth");
    expect(html).toContain("$3,997");
    expect(html).toContain("AI Surfer Wave Audit");
    expect(html.indexOf('data-audit-entry="report"')).toBeGreaterThan(0);
    expect(html.indexOf('data-audit-entry="report"')).toBeLessThan(html.indexOf('id="wave-check-toolkit-title"'));
  });

  it("features the $67 AI Wave Check Toolkit before the higher-tier packages", () => {
    const html = renderReport();
    const toolkitAt = html.indexOf("You spotted your wave. Now ride it without starting from scratch.");
    const handsOnAt = html.indexOf("Want hands-on implementation?");
    const starterAt = html.indexOf("Wave Starter");

    expect(html).toContain("Self-guided option");
    expect(html).toContain("12 Copy-and-Paste AI Prompts");
    expect(html).toContain("60-Minute Implementation Checklist");
    expect(html).toContain("6 AI Fin Lead Follow-Up &amp; Content Templates");
    expect(html).toContain("4-Touch Plug-and-Play Nurture Sequence");
    expect(html).toContain("Instant PDF + Notion download • One-time payment • No giant AI project required");
    expect(html).toContain("Get the AI Wave Check Toolkit — $67 →");
    expect(html).toMatch(/href="https:\/\/buy\.stripe\.com\/14AeVd0hl7lg5aO9ZZ4gg0z"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/);
    expect(toolkitAt).toBeGreaterThanOrEqual(0);
    expect(toolkitAt).toBeLessThan(handsOnAt);
    expect(handsOnAt).toBeLessThan(starterAt);
  });

  it("routes the $67 toolkit and $497 offer to Stripe and higher tiers to strategy-call handoffs", () => {
    const html = renderReport();

    expect(html).toContain("https://buy.stripe.com/14AeVd0hl7lg5aO9ZZ4gg0z");
    expect(html).toContain("https://buy.stripe.com/aFa8wP7JN3500Uy1tt4gg0b");
    expect(html).toContain("https://calendly.com/oceantidedrop/ai-surfer-business-ai-consultation");
    expect(html.match(/https:\/\/calendly\.com\/oceantidedrop\/ai-surfer-business-ai-consultation/g)?.length).toBeGreaterThanOrEqual(2);
    expect(html).not.toContain('href="/audit/checkout"');
  });

  it("records a checkout start when the toolkit link is chosen", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const payloads: unknown[] = [];
    const listener = (event: Event) => payloads.push((event as CustomEvent).detail);
    window.addEventListener("ai-surfer:funnel", listener);

    await act(async () => root.render(reportElement()));

    const link = container.querySelector<HTMLAnchorElement>('a[href="https://buy.stripe.com/14AeVd0hl7lg5aO9ZZ4gg0z"]');
    expect(link?.textContent).toContain("Get the AI Wave Check Toolkit — $67 →");
    expect(link?.target).toBe("_blank");
    expect(link?.rel).toBe("noopener noreferrer");

    await act(async () => {
      link?.addEventListener("click", (event) => event.preventDefault(), { once: true });
      link?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    });

    expect(payloads).toContainEqual({ event: "checkout_start", offer: "AI Wave Check Toolkit", price: 67 });
    expect(JSON.parse(window.sessionStorage.getItem("ai-surfer:offer-context") || "{}")).toMatchObject({
      offerId: "ai-wave-check-toolkit",
      email: "surfer@example.com",
    });

    window.removeEventListener("ai-surfer:funnel", listener);
    window.sessionStorage.removeItem("ai-surfer:offer-context");
    await act(async () => root.unmount());
  });

  it("offers a safe retry when save confirmation is uncertain", async () => {
    const onRetrySave = vi.fn();
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => root.render(reportElement("uncertain", onRetrySave)));

    const retryButton = [...container.querySelectorAll("button")].find(
      (button) => button.textContent?.includes("Retry Save"),
    );
    expect(retryButton).toBeTruthy();

    await act(async () => {
      retryButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    expect(onRetrySave).toHaveBeenCalledOnce();

    await act(async () => root.unmount());
  });
});
