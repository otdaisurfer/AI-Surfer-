import type { Language } from "../../features/languages/Language";
import PurchaseHelpLink from "../support/PurchaseHelpLink";
import { Link } from "react-router-dom";
import { TOOLKIT_NAME, TOOLKIT_OFFERS } from "./constants";

function rememberCheckout(offer: (typeof TOOLKIT_OFFERS)[number]) {
  if (typeof window === "undefined") return;
  const detail = { event: "checkout_start", offer: offer.name, price: offer.price };
  window.dispatchEvent(new CustomEvent("ai-surfer:funnel", { detail }));
  const dataLayer = (window as Window & { dataLayer?: Array<Record<string, unknown>> }).dataLayer;
  dataLayer?.push(detail);
}

export default function ToolkitUpsell({ language = "en" }: { language?: Language }) {
  return (
    <aside
      data-toolkit-upsell="wave-check-results"
      className="mt-6 rounded-[2rem] border border-[#ffc14a]/30 bg-gradient-to-br from-[#ffc14a]/12 via-slate-900/80 to-[#8e55ff]/15 p-7 shadow-2xl backdrop-blur-xl md:p-9"
    >
      <p className="text-xs font-black uppercase tracking-[0.18em] text-[#ffc14a]">Your next friendly step</p>
      <h2 className="mt-2 text-3xl font-black text-white">Take your Wave Check further</h2>
      <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-200">
        Your score shows where to look. The {TOOLKIT_NAME} ($67–$97) walks you through what to do next:
        a 28-page guide plus a Notion workspace with the roadmap, visibility test, copy-paste prompts, social templates, and follow-up sequence.
      </p>
      <PurchaseHelpLink language={language} />
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Link
          to="/toolkit"
          className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-[#18eef1] to-[#8bc6ff] px-6 py-3 text-center font-black text-[#041018]"
        >
          See the AI Wave Check Toolkit
        </Link>
        {TOOLKIT_OFFERS.map((offer) => (
          <a
            key={offer.id}
            href={offer.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => rememberCheckout(offer)}
            className={`inline-flex items-center justify-center rounded-full px-6 py-3 text-center text-sm font-black ${offer.id === "complete" ? "bg-gradient-to-r from-[#ffc14a] to-[#ff9b49] text-[#1a1203]" : "border border-[#18eef1]/40 bg-[#18eef1]/10 text-[#d9fbff]"}`}
          >
            {offer.cta}
          </a>
        ))}
      </div>
    </aside>
  );
}
