import ExplainerVideo from "../../components/ExplainerVideo";
import { Link } from "react-router-dom";
import { useEffect } from "react";
import {
  LEAD_LEAK_EMAIL,
  TOOLKIT_COVER_ALT,
  TOOLKIT_COVER_SRC,
  TOOLKIT_NAME,
  TOOLKIT_OFFERS,
  TOOLKIT_SECTIONS,
} from "./constants";
import { usePageMeta } from "./usePageMeta";

function trackToolkit(detail: { event: "products_view" | "checkout_start"; offer?: string; price?: number }) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("ai-surfer:funnel", { detail }));
  const dataLayer = (window as Window & { dataLayer?: Array<Record<string, unknown>> }).dataLayer;
  dataLayer?.push(detail);
}

export default function Toolkit() {
  usePageMeta({
    title: `${TOOLKIT_NAME} | Ocean Tide Drop AI SURFER`,
    description: "A 28-page AI Wave Check Toolkit and AI Visibility Report, plus an interactive Notion workspace you can duplicate and use today.",
  });

  useEffect(() => {
    trackToolkit({ event: "products_view", offer: TOOLKIT_NAME });
  }, []);

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#040814] text-[#f5fbff]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_10%_0%,rgba(142,85,255,.32),transparent_34%),radial-gradient(circle_at_90%_8%,rgba(24,238,241,.22),transparent_30%),radial-gradient(circle_at_72%_88%,rgba(255,193,74,.14),transparent_28%)]"
      />
      <div className="relative mx-auto max-w-6xl px-5 py-14 md:px-8 md:py-16">
        <section className="grid items-center gap-10 lg:grid-cols-[1.05fr_.95fr]">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.22em] text-[#18eef1]">Ocean Tide Drop AI SURFER</p>
            <h1 className="mt-4 text-4xl font-black tracking-tight text-white md:text-6xl">{TOOLKIT_NAME}</h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-[#c5d5e4]">
              A 28-page branded PDF and an interactive Notion workspace that turn your Free AI Wave Check™ into a clear, friendly plan.
              Plain language. Real next steps. No jargon to decode.
            </p>
            <ExplainerVideo slug="toolkit" />
            <p className="mt-4 text-sm font-bold uppercase tracking-[0.16em] text-[#ffc14a]">$67 essential · $97 Complete Edition</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              {TOOLKIT_OFFERS.map((offer) => (
                <a
                  key={offer.id}
                  href={offer.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackToolkit({ event: "checkout_start", offer: offer.name, price: offer.price })}
                  className={`inline-flex items-center justify-center rounded-full px-6 py-4 text-center font-black ${offer.id === "complete" ? "bg-gradient-to-r from-[#ffc14a] to-[#ff9b49] text-[#1a1203] shadow-[0_14px_40px_rgba(255,193,74,.28)]" : "bg-gradient-to-r from-[#18eef1] to-[#8bc6ff] text-[#041018] shadow-[0_14px_40px_rgba(24,238,241,.24)]"}`}
                >
                  {offer.cta}
                </a>
              ))}
            </div>
            <p className="mt-4 text-sm text-[#9eb2c6]">Secure checkout with Stripe. Your toolkit opens right after purchase.</p>
          </div>
          <figure className="overflow-hidden rounded-[2rem] border border-[#18eef1]/30 bg-white/[0.04] shadow-[0_24px_80px_rgba(24,238,241,.16)]">
            <img
              src={TOOLKIT_COVER_SRC}
              alt={TOOLKIT_COVER_ALT}
              width={629}
              height={557}
              className="block h-auto w-full"
            />
          </figure>
        </section>

        <section className="mt-16" aria-labelledby="toolkit-included-title">
          <div className="max-w-3xl">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[#c9a6ff]">Inside the toolkit</p>
            <h2 id="toolkit-included-title" className="mt-3 text-3xl font-black text-white md:text-5xl">Six sections, ready when you are</h2>
            <p className="mt-4 text-lg leading-8 text-[#c5d5e4]">
              Both editions include the PDF and the Notion workspace. Open the section that matches the wave you want to ride first.
            </p>
          </div>
          <ol className="mt-8 grid gap-5 md:grid-cols-2">
            {TOOLKIT_SECTIONS.map((section, index) => (
              <li key={section.title} className="rounded-[1.7rem] border border-white/10 bg-white/[0.045] p-6">
                <div className="text-sm font-black tracking-[0.16em] text-[#ffc14a]">{String(index + 1).padStart(2, "0")}</div>
                <h3 className="mt-3 text-2xl font-black text-white">{section.title}</h3>
                <p className="mt-3 leading-7 text-[#c5d5e4]">{section.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-16 grid gap-6 lg:grid-cols-2" aria-labelledby="toolkit-editions-title">
          <div className="lg:col-span-2">
            <h2 id="toolkit-editions-title" className="text-3xl font-black text-white md:text-4xl">Pick the edition that fits</h2>
          </div>
          {TOOLKIT_OFFERS.map((offer) => (
            <article
              key={offer.id}
              className={`flex flex-col rounded-[2rem] border p-7 ${offer.id === "complete" ? "border-[#ffc14a]/45 bg-[#ffc14a]/10" : "border-[#18eef1]/25 bg-[#18eef1]/10"}`}
            >
              {offer.id === "complete" && (
                <p className="mb-3 inline-flex w-fit rounded-full bg-[#ffc14a] px-3 py-1 text-[11px] font-black uppercase tracking-wider text-[#1a1203]">
                  Complete Edition
                </p>
              )}
              <h3 className="text-2xl font-black text-white">{offer.name}</h3>
              <p className="mt-3 text-5xl font-black text-[#18eef1]">{offer.priceLabel}</p>
              <p className="mt-4 flex-grow leading-7 text-[#d5e4ef]">{offer.note}</p>
              <a
                href={offer.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackToolkit({ event: "checkout_start", offer: offer.name, price: offer.price })}
                className={`mt-7 inline-flex items-center justify-center rounded-full px-6 py-4 text-center font-black ${offer.id === "complete" ? "bg-gradient-to-r from-[#ffc14a] to-[#ff9b49] text-[#1a1203]" : "bg-gradient-to-r from-[#18eef1] to-[#8bc6ff] text-[#041018]"}`}
              >
                {offer.cta}
              </a>
            </article>
          ))}
        </section>

        <section className="mt-16 rounded-[2rem] border border-white/10 bg-white/[0.04] p-7 md:p-10">
          <h2 className="text-3xl font-black text-white">Start with the free check, or grab the toolkit now</h2>
          <p className="mt-4 max-w-3xl leading-8 text-[#c5d5e4]">
            The Free AI Wave Check™ takes five questions and shows your first opportunity. The toolkit is the keep-and-use guide for the work that comes after.
          </p>
          <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
            <Link to="/wave-check" className="inline-flex font-black text-[#18eef1]">
              Start the Free AI Wave Check™ →
            </Link>
            <a href={LEAD_LEAK_EMAIL} className="inline-flex font-bold text-[#ffc14a]">
              Questions? Email oceantidedrop@gmail.com
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
