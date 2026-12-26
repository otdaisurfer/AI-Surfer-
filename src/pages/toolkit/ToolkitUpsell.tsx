import { Link } from "react-router-dom";
import { TOOLKIT_NAME, TOOLKIT_OFFER, TOOLKIT_PAGE_COUNT } from "./constants";

function rememberCheckout() {
  if (typeof window === "undefined") return;
  const detail = { event: "checkout_start", offer: TOOLKIT_OFFER.name, price: TOOLKIT_OFFER.price };
  window.dispatchEvent(new CustomEvent("ai-surfer:funnel", { detail }));
  const dataLayer = (window as Window & { dataLayer?: Array<Record<string, unknown>> }).dataLayer;
  dataLayer?.push(detail);
}

export default function ToolkitUpsell() {
  return (
    <aside
      data-toolkit-upsell="wave-check-results"
      className="mt-6 rounded-[2rem] border border-[#ffc14a]/30 bg-gradient-to-br from-[#ffc14a]/12 via-slate-900/80 to-[#8e55ff]/15 p-7 shadow-2xl backdrop-blur-xl md:p-9"
    >
      <p className="text-xs font-black uppercase tracking-[0.18em] text-[#ffc14a]">Your next friendly step</p>
      <h2 className="mt-2 text-3xl font-black text-white">Take your Wave Check further</h2>
      <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-200">
        Your score shows where to look. The {TOOLKIT_NAME} is a one-time $67 guide:
        a {TOOLKIT_PAGE_COUNT}-page PDF plus a Notion workspace with the 60-minute roadmap, 12 copy-paste prompts, 6 templates, and a 4-touch follow-up sequence.
        The full 30-day action plan lives in the toolkit.
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Link
          to="/toolkit"
          className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-[#18eef1] to-[#8bc6ff] px-6 py-3 text-center font-black text-[#041018]"
        >
          See the $67 AI Wave Check Toolkit
        </Link>
        <a
          href={TOOLKIT_OFFER.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={rememberCheckout}
          className="inline-flex items-center justify-center rounded-full border border-[#18eef1]/40 bg-[#18eef1]/10 px-6 py-3 text-center text-sm font-black text-[#d9fbff]"
        >
          {TOOLKIT_OFFER.cta}
        </a>
      </div>
    </aside>
  );
}
