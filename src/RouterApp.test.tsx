import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import RouterApp from "./RouterApp";
import { AuthProvider } from "./context/AuthContext";

describe("shared site branding", () => {
  it.each(["/wave-check", "/login"])(
    "keeps the centered Ocean Tide Drop emblem above %s",
    (route) => {
      const html = renderToStaticMarkup(
        <MemoryRouter initialEntries={[route]}>
          <AuthProvider><RouterApp /></AuthProvider>
        </MemoryRouter>,
      );
      const headerPosition = html.indexOf('aria-label="Ocean Tide Drop AI Surfer brand"');
      const routeContentPosition = html.indexOf('data-site-route-content="true"');
      expect(headerPosition).toBeGreaterThanOrEqual(0);
      expect(routeContentPosition).toBeGreaterThan(headerPosition);
      expect(html).toContain('data-site-emblem="true"');
      expect(html).toContain('src="/images/brand/ai-surfer-christmas.svg"');
    },
  );

  it("renders the approved AI Surfer landing page at the site root", () => {
    const html = renderToStaticMarkup(<MemoryRouter initialEntries={["/"]}><AuthProvider><RouterApp /></AuthProvider></MemoryRouter>);
    expect(html).toContain("Stop losing customers to slow follow-up and missed AI searches.");
    expect(html).toContain("THE AI SURFER PRODUCT WAVE");
    expect(html).toContain('aria-label="Ocean Tide Drop AI SURFER home"');
    expect(html).toContain('data-homepage-logo="true"');
    expect(html).toContain('src="/images/brand/ai-surfer-christmas.svg"');
    expect(html).not.toContain('aria-label="Ocean Tide Drop AI Surfer brand"');
    expect(html).toContain("Get My Free AI Wave Check");
  });

  it("keeps the seven-step revenue funnel and colored product actions on the landing page", () => {
    const html = renderToStaticMarkup(<MemoryRouter initialEntries={["/"]}><AuthProvider><RouterApp /></AuthProvider></MemoryRouter>);
    const funnelStages = ["LAND", "CAPTURE", "AUDIT", "RESULTS", "SELL", "IMPLEMENT", "RETAIN"];
    const funnelStart = html.indexOf('aria-label="AI Surfer revenue funnel"');
    expect(funnelStart).toBeGreaterThanOrEqual(0);
    funnelStages.reduce((previousPosition, stage) => {
      const stagePosition = html.indexOf(`>${stage}<`, previousPosition + 1);
      expect(stagePosition).toBeGreaterThan(previousPosition);
      return stagePosition;
    }, funnelStart);
    expect(html.match(/class="product-card-cta"/g)).toHaveLength(2);
    expect(html).toContain("Lead Leak Finder");
    expect(html).toContain('href="#lead-leak-finder"');
  });

  it("makes the Free AI Wave Check the primary homepage conversion action", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/"]}>
        <AuthProvider><RouterApp /></AuthProvider>
      </MemoryRouter>,
    );

    expect(html).toContain("Get My Free AI Wave Check");
    expect(html).toContain('data-funnel-cta="hero-wave-check"');
    expect(html).toContain('href="/wave-check"');
    expect(html).not.toContain('href="https://otdaisurfer.surf/wave-check"');
  });

  it("explains the Wave Check path from assessment to implementation", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/"]}>
        <AuthProvider><RouterApp /></AuthProvider>
      </MemoryRouter>,
    );

    expect(html).toContain("How the Wave Check works");
    expect(html).toContain("See your strongest AI opportunity");
    expect(html).toContain("Get a clear next step");
    expect(html).toContain("Turn the recommendation into action");
    expect(html).toContain("See Implementation Options");
    expect(html).toContain('href="/pricing"');
  });

  it("keeps products, pricing, and members connected to the funnel", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/"]}>
        <AuthProvider><RouterApp /></AuthProvider>
      </MemoryRouter>,
    );

    expect(html).toContain("THE AI SURFER PRODUCT WAVE");
    expect(html).toContain('href="/pricing"');
    expect(html).toContain('href="/members"');
    expect(html).toContain('href="/toolkit"');
    expect(html).toContain('data-funnel-cta="members"');
    expect(html).toContain('data-funnel-cta="product"');
  });

  it("opens a dedicated password-recovery screen from the email link", () => {
    const html = renderToStaticMarkup(<MemoryRouter initialEntries={["/reset-password"]}><AuthProvider><RouterApp /></AuthProvider></MemoryRouter>);
    expect(html).toContain("Set a New Password");
    expect(html).toContain("Choose a secure new password for your AI-Surfer account.");
  });

  it("renders the approved three-offer launch pricing at /pricing", () => {
    const html = renderToStaticMarkup(<MemoryRouter initialEntries={["/pricing"]}><AuthProvider><RouterApp /></AuthProvider></MemoryRouter>);
    expect(html).toContain("Wave Starter");
    expect(html).toContain("$497");
    expect(html).toContain("Wave Builder");
    expect(html).toContain("$1,997");
    expect(html).toContain("Tsunami Growth");
    expect(html).toContain("$3,997");
    expect(html).not.toContain("$197");
    expect(html).not.toContain("$2,997");
    expect(html).not.toContain("20% off");
    expect(html).not.toContain("AI SURFER 20");
    expect(html).not.toContain("AI SURFER20");
  });

  it("renders the privacy policy route", () => {
    const html = renderToStaticMarkup(<MemoryRouter initialEntries={["/privacy"]}><AuthProvider><RouterApp /></AuthProvider></MemoryRouter>);
    expect(html).toContain("Privacy Policy");
  });

  it("renders the terms route", () => {
    const html = renderToStaticMarkup(<MemoryRouter initialEntries={["/terms"]}><AuthProvider><RouterApp /></AuthProvider></MemoryRouter>);
    expect(html).toContain("Terms of Service");
  });

  it("renders the support route with the site contact email", () => {
    const html = renderToStaticMarkup(<MemoryRouter initialEntries={["/support"]}><AuthProvider><RouterApp /></AuthProvider></MemoryRouter>);
    expect(html).toContain(">Support<");
    expect(html).toContain("oceantidedropservice@gmail.com");
    expect(html).toContain("Refunds and billing help");
    expect(html).toContain('href="/pricing"');
    expect(html).toContain('href="/products"');
    expect(html).toContain('href="/toolkit"');
    expect(html).toContain('href="/wave-check"');
    expect(html).not.toContain("support@aisurfer.com");
  });

  it("renders the toolkit offer and post-purchase delivery routes", () => {
    const offer = renderToStaticMarkup(<MemoryRouter initialEntries={["/toolkit"]}><AuthProvider><RouterApp /></AuthProvider></MemoryRouter>);
    expect(offer).toContain("AI Wave Check Toolkit");
    expect(offer).toContain("/toolkit/checkout");
    expect(offer).not.toContain("https://buy.stripe.com/4gMbJ11lp9to1YC5JJ4gg0y");
    expect(offer).not.toContain("Complete Edition");

    const delivery = renderToStaticMarkup(<MemoryRouter initialEntries={["/toolkit-access"]}><AuthProvider><RouterApp /></AuthProvider></MemoryRouter>);
    expect(delivery).toContain("Your AI Wave Check Toolkit is ready!");
    expect(delivery).toContain("/api/toolkit-pdf?token=");

    const instant = renderToStaticMarkup(<MemoryRouter initialEntries={["/toolkit-download"]}><AuthProvider><RouterApp /></AuthProvider></MemoryRouter>);
    expect(instant).toContain("your AI Wave Check Toolkit");
    expect(instant).toContain('href="/api/toolkit-pdf?token=');
    expect(instant).toContain('download="AI-Wave-Check-Toolkit.pdf"');
    expect(instant).not.toContain('href="/downloads/AI-Wave-Check-Toolkit.pdf"');
    expect(instant).toContain('href="https://app.notion.com/p/4353390315fe81ac87e0e77e88964c35"');
    expect(instant).toContain('href="https://buy.stripe.com/cNi4gz1lp9to46K2xx4gg0c"');
  });

  it.each([
    "/audit/success?payment_link=1&session_id=synthetic-session",
    "/audit/success",
  ])("offers manual audit intake without claiming payment for %s", (path) => {
    const html = renderToStaticMarkup(<MemoryRouter initialEntries={[path]}><AuthProvider><RouterApp /></AuthProvider></MemoryRouter>);
    expect(html).toContain("Start your audit");
    expect(html).toContain('href="mailto:oceantidedropservice@gmail.com?subject=');
    expect(html).toContain("verify your payment in Stripe");
    expect(html).not.toContain("Your AEO Wave Audit Is Paid");
    expect(html).not.toContain("synthetic-session");
    expect(html).not.toContain('href="/audit/intake');
  });

  it("keeps the signed-in verification route for an ordinary audit return", () => {
    const path = "/audit/success?session_id=synthetic%2Bsession%2F";
    const html = renderToStaticMarkup(<MemoryRouter initialEntries={[path]}><AuthProvider><RouterApp /></AuthProvider></MemoryRouter>);
    expect(html).toContain('href="/audit/intake?session_id=synthetic%2Bsession%2F"');
    expect(html).toContain("Sign in to verify your Stripe payment");
    expect(html).not.toContain("Your AEO Wave Audit Is Paid");
  });

  it("renders a 404 page for unknown routes", () => {
    const html = renderToStaticMarkup(<MemoryRouter initialEntries={["/not-a-route"]}><AuthProvider><RouterApp /></AuthProvider></MemoryRouter>);
    expect(html).toContain("That wave drifted out to sea.");
  });

  it("serves the $197 Lead Leak Review at /lead-leak-finder", () => {
    const html = renderToStaticMarkup(<MemoryRouter initialEntries={["/lead-leak-finder"]}><AuthProvider><RouterApp /></AuthProvider></MemoryRouter>);
    expect(html).toContain("Lead Leak Review");
    expect(html).toContain("$197");
    expect(html).toContain("Buy Lead Leak Review");
    expect(html).toContain('href="https://buy.stripe.com/cNi4gz1lp9to46K2xx4gg0c"');
    expect(html).not.toContain("That wave drifted out to sea.");
  });
});
