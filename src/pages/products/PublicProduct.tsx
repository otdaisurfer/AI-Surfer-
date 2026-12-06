import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import AiFinChat from "../../features/ai-fin/AiFinChat";
import ProductVisual from "../../components/ProductVisual";
import NotFound from "../not-found/NotFound";
import { getPublicOffer } from "./publicOffers";
import { getProductExplainer } from "./productExplainers";

function OfferDetails({ offer }: { offer: NonNullable<ReturnType<typeof getPublicOffer>> }) {
  const { slug, title, price, priceValue, text, includes, timing, kind, href, cta } = offer;
  const explainer = getProductExplainer(slug);
  useEffect(() => {
    const oldTitle = document.title;
    document.title = `${title} | Ocean Tide Drop AI SURFER`;
    return () => { document.title = oldTitle; };
  }, [title]);

  const trackNextStep = () => {
    if (kind === "contact") return;
    const event = kind === "checkout" ? "checkout_start" : kind === "strategy" ? "strategy_call_click" : "wave_check_start";
    const detail = { event, offer: title, price: priceValue };
    window.dispatchEvent(new CustomEvent("ai-surfer:funnel", { detail }));
    (window as Window & { dataLayer?: Array<Record<string, unknown>> }).dataLayer?.push(detail);
  };

  const buttonClass = "inline-flex rounded-full bg-cyan-300 px-6 py-3 font-black text-slate-950";

  return (
    <main className="min-h-screen bg-slate-950 px-5 py-12 text-white">
      <div className="mx-auto max-w-4xl space-y-8">
        <nav aria-label="Offer navigation" className="flex flex-wrap gap-4 text-cyan-300">
          <Link to="/pricing#packages">← Pricing</Link>
          <Link to="/products">All products</Link>
        </nav>
        <header className="rounded-3xl border border-cyan-300/40 bg-cyan-300/10 p-6 sm:p-9">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">Ocean Tide Drop AI SURFER</p>
          <h1 className="mt-3 text-4xl font-black sm:text-5xl">{title}</h1>
          <p className="mt-3 text-2xl font-bold text-pink-200">{price}</p>
          <p className="mt-4 text-lg leading-8 text-slate-200">{text}</p>
          <div className="mt-6">
            {kind === "free" || kind === "contact" ? <Link className={buttonClass} to={href} onClick={trackNextStep}>{cta}</Link>
              : <a className={buttonClass} href={href} onClick={trackNextStep}>{cta}</a>}
          </div>
          {kind === "strategy" && <p className="mt-3 text-sm text-slate-200">This opens booking, not payment.</p>}
          {kind === "checkout" && <p className="mt-3 text-sm text-slate-200">This opens Stripe checkout without an AI SURFER login.</p>}
        </header>
        <ProductVisual slug={slug} />
        <section aria-labelledby="offer-includes" className="rounded-3xl border border-white/15 p-6">
          <h2 id="offer-includes" className="text-2xl font-black">What’s included</h2>
          <ul className="mt-4 list-disc space-y-2 pl-6 text-slate-200">
            {includes.map((item) => <li key={item}>{item}</li>)}
          </ul>
          <h2 className="mt-7 text-xl font-bold">How long it takes</h2>
          <p className="mt-2 leading-7 text-slate-200">{timing}</p>
        </section>
        {explainer && (
          <section aria-labelledby="offer-explainer" className="rounded-3xl border border-cyan-300/30 bg-cyan-300/5 p-6">
            <h2 id="offer-explainer" className="text-2xl font-black">Wave Handler and AI Fin explain {title}</h2>
            <p className="mt-2 text-sm text-slate-300">A quick read about this specific offer.</p>
            <dl className="mt-4 space-y-4 text-slate-200">
              <div><dt className="font-bold text-pink-200">Wave Handler</dt><dd>{explainer[0]}</dd></div>
              <div><dt className="font-bold text-cyan-200">AI Fin</dt><dd>{explainer[1]}</dd></div>
            </dl>
          </section>
        )}
        <section aria-labelledby="offer-overview-video" className="rounded-3xl border border-white/15 p-6">
          <h2 id="offer-overview-video" className="text-2xl font-black">How the AI SURFER offers fit together</h2>
          <p className="mt-2 text-slate-200">This is the general offer-ladder walkthrough, not a product-specific demo.</p>
          <video className="mt-4 w-full rounded-xl" controls playsInline preload="none">
            <source src="/videos/offer-ladder.mp4" type="video/mp4" />
            <track kind="captions" src="/videos/offer-ladder.vtt" srcLang="en" label="English" default />
          </video>
        </section>
        <section aria-labelledby="ask-ai-fin" className="rounded-3xl border border-cyan-300/40 p-6">
          <h2 id="ask-ai-fin" className="text-2xl font-black">Ask AI Fin about {title}</h2>
          <p className="mt-2 mb-4 text-slate-200">For exact delivery timing or anything not covered here, <Link className="text-cyan-300 underline" to="/contact">contact the AI SURFER team</Link>.</p>
          <AiFinChat key={slug} mode="public" embedded offerName={title} />
        </section>
      </div>
    </main>
  );
}

export default function PublicProduct() {
  const { slug } = useParams();
  const offer = getPublicOffer(slug ?? "");
  return offer ? <OfferDetails key={offer.slug} offer={offer} /> : <NotFound />;
}
