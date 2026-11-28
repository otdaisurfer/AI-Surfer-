import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import RouterApp from "./RouterApp";
import { SERVICE_OFFERS } from "./pages/members/serviceOffers";

vi.mock("./context/AuthContext", () => ({ useAuth: () => ({ session: null, user: null, loading: false }) }));

function renderGuest(path: string) {
  const page = document.createElement("div");
  page.innerHTML = renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}><RouterApp /></MemoryRouter>,
  );
  return page;
}

function buyLink(page: HTMLElement, href: string) {
  return page.querySelector(`main a[href="${href}"]`);
}

describe("guest service purchase path", () => {
  it("keeps Services details and optional support accessible without promoting membership", () => {
    const page = renderGuest("/services");
    expect(page.textContent).toContain("Services & Payments");
    expect(page.querySelector('a[href="https://buy.stripe.com/cNi00j5BFcFAcDg7RR4gg03"]')).toBeNull();
    for (const offer of SERVICE_OFFERS) {
      const card = page.querySelector(`#${offer.slug}`);
      expect(card?.querySelector(`a[href="/products/${offer.slug}"]`)).not.toBeNull();
      expect(card?.querySelector(`a[href="${offer.support.checkoutUrl}"]`)).not.toBeNull();
      const offerPage = renderGuest(`/products/${offer.slug}`);
      expect(buyLink(offerPage, offer.checkoutUrl)).not.toBeNull();
    }
  });

  it("routes Pricing and Products cards to signed-out offer details rather than login", () => {
    for (const path of ["/pricing", "/products"]) {
      const page = renderGuest(path);
      for (const slug of ["aeo-wave-audit", "wave-scout", "content-creator", "big-kahuna"]) {
        expect(buyLink(page, `/products/${slug}`)).not.toBeNull();
      }
      expect(page.querySelector('main a[href^="/members/"]')).toBeNull();
    }
  });

  it.each([
    ["aeo-wave-audit", "AEO + GEO Wave Audit", "https://buy.stripe.com/eVq4gzaVZ350cDg5JJ4gg0a"],
    ["wave-starter", "Wave Starter", "https://buy.stripe.com/aFa8wP7JN3500Uy1tt4gg0b"],
    ["wave-builder", "Wave Builder", "https://calendly.com/oceantidedrop/ai-surfer-business-ai-consultation"],
    ["tsunami-growth", "Tsunami Growth", "https://calendly.com/oceantidedrop/ai-surfer-business-ai-consultation"],
    ["free-ai-wave-check", "Free AI Wave Check", "/wave-check"],
    ["prompt-architect", "Prompt Architect", "/contact"],
  ])("renders %s with the right guest CTA and an offer-specific Ask AI Fin", (slug, title, href) => {
    const page = renderGuest(`/products/${slug}`);
    expect(page.querySelector("h1")?.textContent).toBe(title);
    expect(page.textContent).toContain("What’s included");
    expect(page.textContent).toContain("How long it takes");
    expect(page.textContent).toContain(`Ask AI Fin about ${title}`);
    expect(page.querySelector('input[aria-label="Message AI Fin"]')).not.toBeNull();
    expect(page.querySelector('video track[kind="captions"]')).not.toBeNull();
    expect(buyLink(page, href)).not.toBeNull();
    expect(page.querySelector('main a[href="/login"], main a[href^="/members/"]')).toBeNull();
  });

  it("renders a not-found page, not a checkout or chat, for an unknown product", () => {
    const page = renderGuest("/products/not-a-real-offer");
    expect(page.textContent).toContain("That wave drifted out to sea");
    expect(page.querySelector('main a[href^="https://buy.stripe.com/"]')).toBeNull();
    expect(page.querySelector('input[aria-label="Message AI Fin"]')).toBeNull();
  });
});
