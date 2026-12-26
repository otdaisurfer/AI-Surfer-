import { Link } from "react-router-dom";
import { useEffect } from "react";
import {
  CONTACT_EMAIL,
  LEAD_LEAK_EMAIL,
  TOOLKIT_COVER_ALT,
  TOOLKIT_COVER_SRC,
  TOOLKIT_NAME,
  TOOLKIT_OFFER,
  TOOLKIT_PAGE_COUNT,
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
    description: `A ${TOOLKIT_PAGE_COUNT}-page AI Wave Check Toolkit, plus an interactive Notion workspace you can duplicate and use today.`,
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
              A {TOOLKIT_PAGE_COUNT}-page branded PDF and an interactive Notion workspace that turn your Free AI Wave Check™ into a clear, friendly plan.
              Plain language. Real next steps. No jargon to decode.
            </p>
            <p className="mt-4 text-sm font-bold uppercase tracking-[0.16em] text-[#ffc14a]">One-time $67 toolkit</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <a
                href={TOOLKIT_OFFER.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackToolkit({ event: "checkout_start", offer: TOOLKIT_OFFER.name, price: TOOLKIT_OFFER.price })}
                className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-[#18eef1] to-[#8bc6ff] px-6 py-4 text-center font-black text-[#041018] shadow-[0_14px_40px_rgba(24,238,241,.24)]"
              >
                {TOOLKIT_OFFER.cta}
              </a>
            </div>
            <p className="mt-4 text-sm text-[#9eb2c6]">Secure checkout with Stripe. Your toolkit opens right after purchase.</p>
            <p className="mt-3 text-sm leading-6 text-[#9eb2c6]">
              Want a done-for-you visibility review instead? The <Link to="/pricing" className="font-bold text-[#18eef1]">$97 AEO Wave Audit</Link> is a separate audit offer.
            </p>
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
            <h2 id="toolkit-included-title" className="mt-3 text-3xl font-black text-white md:text-5xl">Five sections, ready when you are</h2>
            <p className="mt-4 text-lg leading-8 text-[#c5d5e4]">
              The $67 toolkit includes the {TOOLKIT_PAGE_COUNT}-page PDF and the Notion workspace. Open the section that matches the wave you want to ride first.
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

        <section className="mt-16 rounded-[2rem] border border-[#18eef1]/25 bg-[#18eef1]/10 p-7">
          <h2 className="text-3xl font-black text-white">{TOOLKIT_OFFER.name}</h2>
          <p className="mt-3 text-5xl font-black text-[#18eef1]">{TOOLKIT_OFFER.priceLabel}</p>
          <p className="mt-4 max-w-3xl leading-7 text-[#d5e4ef]">{TOOLKIT_OFFER.note}</p>
          <a
            href={TOOLKIT_OFFER.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackToolkit({ event: "checkout_start", offer: TOOLKIT_OFFER.name, price: TOOLKIT_OFFER.price })}
            className="mt-7 inline-flex items-center justify-center rounded-full bg-gradient-to-r from-[#18eef1] to-[#8bc6ff] px-6 py-4 text-center font-black text-[#041018]"
          >
            {TOOLKIT_OFFER.cta}
          </a>
        </section>

        <section className="mt-16 rounded-[2rem] border border-white/10 bg-white/[0.04] p-7 md:p-10">
          <h2 className="text-3xl font-black text-white">Start with the free check, or grab the toolkit now</h2>
          <p className="mt-4 max-w-3xl leading-8 text-[#c5d5e4]">
            The Free AI Wave Check™ takes five questions and shows your first opportunity. The $67 toolkit is the keep-and-use guide for the work that comes after. After purchase, the $197 Lead Leak Finder is the optional hands-on next step.
          </p>
          <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
            <Link to="/wave-check" className="inline-flex font-black text-[#18eef1]">
              Start the Free AI Wave Check™ →
            </Link>
            <a href={LEAD_LEAK_EMAIL} className="inline-flex font-bold text-[#ffc14a]">
              Questions? Email {CONTACT_EMAIL}
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
