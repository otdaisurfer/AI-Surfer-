import ExplainerVideo from "../../components/ExplainerVideo";
import ProductVisualCatalog from "../../components/ProductVisualCatalog";
import WaveHandlerVisual from "../../components/WaveHandlerVisual";
import { useEffect } from "react";
import { strategyCallUrl as STRATEGY_CALL_URL } from "./strategyCall";
import { TOOLKIT_CHECKOUT_URL, TOOLKIT_NAME, TOOLKIT_PAGE_COUNT, TOOLKIT_PRICE } from "../toolkit/constants";

const AEO_WAVE_AUDIT_URL = "/audit/checkout";
const WAVE_STARTER_URL = "/wave-starter/checkout";

const STRATEGY_EMAIL = "mailto:oceantidedropservice@gmail.com?subject=AI%20Surfer%20Strategy%20Call";

type FunnelEvent = {
  event: "pricing_view" | "offer_click" | "checkout_start" | "strategy_call_click" | "wave_check_start";
  offer?: string;
  price?: number;
};

function trackFunnelEvent(detail: FunnelEvent) {
  if (typeof window === "undefined") return;

  window.dispatchEvent(new CustomEvent("ai-surfer:funnel", { detail }));

  const dataLayer = (window as Window & { dataLayer?: Array<Record<string, unknown>> }).dataLayer;
  dataLayer?.push(detail);
}

const offers = [
  {
    title: TOOLKIT_NAME,
    price: "$67",
    priceValue: TOOLKIT_PRICE,
    text: `A one-time ${TOOLKIT_PAGE_COUNT}-page PDF and Notion workspace with 12 prompts, 6 templates, and a 4-touch follow-up sequence after your free Wave Check.`,
    cta: "Get the $67 Toolkit",
    href: TOOLKIT_CHECKOUT_URL,
    productPath: "/products/wave-check-toolkit",
    kind: "checkout" as const,
    featured: true,
  },
  {
    title: "AEO Wave Audit",
    price: "$97",
    priceValue: 97,
    text: "A separate done-for-you audit: see how your business appears across AI answers, generative search, and traditional search—and get the clearest visibility fixes to make first.",
    cta: "Get My Audit",
    href: AEO_WAVE_AUDIT_URL,
    productPath: "/products/aeo-wave-audit",
    kind: "checkout" as const,
  },
  {
    title: "Wave Starter",
    price: "$497",
    priceValue: 497,
    text: "A focused implementation sprint to turn your clearest AI opportunity into a working business system.",
    cta: "Start My Build",
    href: WAVE_STARTER_URL,
    productPath: "/products/wave-starter",
    kind: "checkout" as const,
  },
  // NOTE: Wave Builder ($1,997) and Tsunami Growth ($3,997) have no buy path yet —
  // no Stripe payment links exist for them. Do not point these at a checkout URL
  // until the links are created in Stripe, and do not activate them until the SC
  // retail license + sales-tax setup is done (SC tax gate). Strategy call for now.
  {
    title: "Wave Builder",
    price: "$1,997",
    priceValue: 1997,
    text: "A larger build for businesses ready to connect AI visibility, lead flow, follow-up, and automation into one practical growth system.",
    cta: "Book a Strategy Call",
    href: STRATEGY_CALL_URL,
    productPath: "/products/wave-builder",
    kind: "strategy" as const,
  },
  {
    title: "Tsunami Growth",
    price: "$3,997",
    priceValue: 3997,
    text: "Strategy plus deeper implementation for businesses that need multiple AI systems working together across the customer journey.",
    cta: "Book a Strategy Call",
    href: STRATEGY_CALL_URL,
    productPath: "/products/tsunami-growth",
    kind: "strategy" as const,
  },
];

export default function Pricing() {
  useEffect(() => {
    trackFunnelEvent({ event: "pricing_view" });
  }, []);

  const handleOfferClick = (offer: (typeof offers)[number]) => {
    trackFunnelEvent({ event: "offer_click", offer: offer.title, price: offer.priceValue });

    if (offer.kind === "checkout") {
      trackFunnelEvent({ event: "checkout_start", offer: offer.title, price: offer.priceValue });
      return;
    }

    trackFunnelEvent({ event: "strategy_call_click", offer: offer.title, price: offer.priceValue });
  };

  return (
    <main className="christmas-offers min-h-screen bg-slate-950 px-5 py-8 text-white">
      <section className="mx-auto max-w-6xl">
        <div className="text-center">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-200">Ocean Tide Drop AI SURFER</p>
          <h1 className="mt-3 text-3xl font-black text-white md:text-5xl">Simple AI Help for Small Businesses, Starting Free</h1>
          <p className="mx-auto mt-4 max-w-3xl text-base leading-7 text-slate-100 md:text-lg">
            Ocean Tide Drop AI SURFER serves small businesses across the United States from Charleston, SC. The Free AI Wave Check takes about two minutes. The $67 AI Wave Check Toolkit is the self-guided next step. The $97 AEO Wave Audit is a separate done-for-you review of how your business appears in AI answers.
          </p>
          <p className="mx-auto mt-4 max-w-3xl text-base leading-7 text-slate-100 md:text-lg">
            If you are comparing AEO cost or local AI visibility, read{" "}
            <a href="/aeo-wave-audit" className="font-bold text-cyan-200 hover:text-white">what the $97 AEO Wave Audit includes</a>
            {", "}
            <a href="/blog/what-does-an-aeo-audit-include-and-cost/" className="font-bold text-cyan-200 hover:text-white">what an AEO audit includes and what it costs</a>
            {", "}
            <a href="/blog/charleston-small-business-chatgpt-google-ai-overviews/" className="font-bold text-cyan-200 hover:text-white">how a Charleston, SC small business can get recommended by ChatGPT and Google AI Overviews</a>
            {", "}
            <a href="/blog/how-to-get-ai-help-for-your-small-business/" className="font-bold text-cyan-200 hover:text-white">how to get AI help or AI automation for a small business</a>
            {", and "}
            <a href="/charleston-ai-automation/" className="font-bold text-cyan-200 hover:text-white">AI automation help for small businesses in Charleston, SC</a>.
          </p>
          <ExplainerVideo slug="pricing" />
        </div>

        <div id="packages" className="mt-8 scroll-mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {offers.map((offer) => (
            <article key={offer.title} className={`rounded-3xl border p-7 ${offer.featured ? "border-cyan-300 bg-cyan-300/10" : "border-white/10 bg-white/[0.04]"}`}>
              <h2 className="text-2xl font-black"><a href={offer.productPath}>{offer.title}</a></h2>
              <div className="mt-3 text-4xl font-black text-cyan-300">{offer.price}</div>
              <p className="mt-4 leading-7 text-slate-300">{offer.text}</p>
              <a
                href={offer.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleOfferClick(offer)}
                className="mt-7 inline-flex rounded-full bg-cyan-300 px-6 py-3 font-black text-slate-950"
              >
                {offer.cta}
              </a>
            </article>
          ))}
        </div>

        <WaveHandlerVisual />

        <section className="mt-12">
          <h2 className="text-3xl font-black">Explore every AI SURFER product</h2>
          <p className="mt-3 text-slate-300">Your Wave Handler and AI Fin show each product in action. Choose a product to explore its next step.</p>
          <ProductVisualCatalog />
        </section>

        <section className="mt-10 rounded-3xl border border-pink-200/40 bg-white/[0.04] p-7">
          <h2 className="text-2xl font-black">Services & Optional Support</h2>
          <p className="mt-3 leading-7 text-slate-300">Choose a focused service for your business. Optional monthly support is priced separately.</p>
          <a href="/services" className="mt-4 inline-flex font-bold text-pink-200">View all services & optional support →</a>
        </section>

        <div className="mx-auto mt-12 max-w-3xl rounded-3xl border border-white/10 bg-white/[0.04] p-7 text-slate-300">
          <h2 className="text-2xl font-black text-white">Not sure which wave fits?</h2>
          <p className="mt-3 leading-7">Use the free AI Wave Check first, then choose the smallest implementation that solves the clearest business problem.</p>
          <a
            href="/wave-check"
            onClick={() => trackFunnelEvent({ event: "wave_check_start" })}
            className="mt-5 inline-flex font-black text-cyan-300"
          >
            Start the free AI Wave Check →
          </a>
          <p className="mt-5 text-sm text-slate-400">
            Prefer email? <a href={STRATEGY_EMAIL} className="font-semibold text-cyan-300">Contact Ocean Tide Drop AI SURFER</a>.
          </p>
          <p className="mt-3 text-sm text-slate-400">
            Questions about a charge, a refund, or a download? <a href="/support" className="font-semibold text-cyan-300">Visit support</a>.
          </p>
        </div>
      </section>
    </main>
  );
}
