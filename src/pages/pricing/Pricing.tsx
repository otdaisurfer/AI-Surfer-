import ProductVisualCatalog from "../../components/ProductVisualCatalog";
import WaveHandlerVisual from "../../components/WaveHandlerVisual";
import { useEffect } from "react";
import { PRICING_OFFERS, productDetailsPath } from "../products/publicOffers";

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

export default function Pricing() {
  useEffect(() => {
    trackFunnelEvent({ event: "pricing_view" });
  }, []);


  return (
    <main className="min-h-screen bg-slate-950 px-5 py-16 text-white">
      <section className="mx-auto max-w-6xl">
        <div className="text-center">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-300">Ocean Tide Drop AI SURFER</p>
          <h1 className="mt-3 text-5xl font-black md:text-6xl">Choose Your AI Wave 🌊</h1>
          <p className="mx-auto mt-5 max-w-3xl text-lg leading-8 text-slate-300">
            Start with the $97 AEO + GEO Wave Audit to see where your business is missing from AI answers, then choose the implementation wave that fits the opportunity.
          </p>
        </div>

      <WaveHandlerVisual />

        <div id="packages" className="mt-12 scroll-mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {PRICING_OFFERS.map((offer) => (
            <article key={offer.title} className={`rounded-3xl border p-7 ${offer.featured ? "border-cyan-300 bg-cyan-300/10" : "border-white/10 bg-white/[0.04]"}`}>
              <h2 className="text-2xl font-black">{offer.title}</h2>
              <div className="mt-3 text-4xl font-black text-cyan-300">{offer.price}</div>
              <p className="mt-4 leading-7 text-slate-300">{offer.text}</p>
              <a
                href={productDetailsPath(offer.slug)}
                onClick={() => trackFunnelEvent({ event: "offer_click", offer: offer.title, price: offer.priceValue })}
                className="mt-7 inline-flex rounded-full bg-cyan-300 px-6 py-3 font-black text-slate-950"
              >
                View {offer.title} details
              </a>
            </article>
          ))}
        </div>

        <section className="mt-12">
          <h2 className="text-3xl font-black">Explore every AI SURFER product</h2>
          <p className="mt-3 text-slate-300">Your Wave Handler and AI Fin show each product in action. Choose a product to explore its next step.</p>
          <ProductVisualCatalog />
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
          <p className="mt-4"><a href="/services" className="font-semibold text-cyan-300">View services and optional support →</a></p>
          <p className="mt-5 text-sm text-slate-400">
            Prefer email? <a href={STRATEGY_EMAIL} className="font-semibold text-cyan-300">Contact Ocean Tide Drop AI SURFER</a>.
          </p>
        </div>
      </section>
    </main>
  );
}
