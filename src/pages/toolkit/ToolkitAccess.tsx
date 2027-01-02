import { Link } from "react-router-dom";
import {
  CONTACT_EMAIL,
  LEAD_LEAK_EMAIL,
  LEAD_LEAK_FINDER_CHECKOUT_URL,
  TOOLKIT_COVER_ALT,
  TOOLKIT_COVER_SRC,
  TOOLKIT_NOTION_EMBED_SRC,
  TOOLKIT_NOTION_HREF,
  TOOLKIT_PAGE_COUNT,
  TOOLKIT_START_STEPS,
} from "./constants";
import ToolkitPaidDownload from "./ToolkitPaidDownload";
import { TOOLKIT_PDF_FILE_NAME } from "./toolkitPdfAccess";
import { usePageMeta } from "./usePageMeta";
import { useToolkitPurchase } from "./useToolkitPurchase";

export default function ToolkitAccess() {
  useToolkitPurchase();
  usePageMeta({
    title: "Your AI Wave Check Toolkit is ready | Ocean Tide Drop AI SURFER",
    description: "Download your 20-page AI Wave Check Toolkit PDF and open your Notion workspace.",
    robots: "noindex, nofollow",
  });

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#040814] text-[#f5fbff]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_8%_12%,rgba(24,238,241,.24),transparent_32%),radial-gradient(circle_at_92%_0%,rgba(142,85,255,.28),transparent_30%),radial-gradient(circle_at_50%_100%,rgba(255,193,74,.12),transparent_28%)]"
      />
      <div className="relative mx-auto max-w-4xl px-5 py-14 md:px-8 md:py-16">
        <p className="text-xs font-black uppercase tracking-[0.22em] text-[#18eef1]">Ocean Tide Drop AI SURFER</p>
        <h1 className="mt-4 text-4xl font-black tracking-tight text-white md:text-6xl">Your AI Wave Check Toolkit is ready!</h1>
        <p className="mt-5 text-lg leading-8 text-[#c5d5e4]">
          Welcome ashore. Your {TOOLKIT_PAGE_COUNT}-page guide and interactive Notion workspace are here, ready for a calm first session.
        </p>

        <figure className="mt-8 overflow-hidden rounded-[2rem] border border-[#ffc14a]/30 shadow-[0_20px_70px_rgba(255,193,74,.12)]">
          <img src={TOOLKIT_COVER_SRC} alt={TOOLKIT_COVER_ALT} width={629} height={557} className="block h-auto w-full" />
        </figure>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <ToolkitPaidDownload
            file="toolkit"
            fileName={TOOLKIT_PDF_FILE_NAME}
            label="Download the toolkit PDF"
            className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-[#18eef1] to-[#8bc6ff] px-6 py-4 text-center font-black text-[#041018]"
          />
          <a
            href={TOOLKIT_NOTION_HREF}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-[#ffc14a] to-[#ff9b49] px-6 py-4 text-center font-black text-[#1a1203]"
          >
            Open the Notion workspace
          </a>
        </div>
        <p className="mt-4 text-sm leading-6 text-[#b7c9d8]">
          In Notion, click <strong className="text-white">Duplicate</strong> so you save a personal copy you can edit, check off, and keep.
        </p>

        <section className="mt-10" aria-labelledby="toolkit-workspace-title">
          <h2 id="toolkit-workspace-title" className="text-3xl font-black text-white">Your Notion workspace</h2>
          <p className="mt-3 leading-7 text-[#c5d5e4]">
            The workspace is embedded below so you can browse it right here. Open it in Notion and click Duplicate when you want a copy you can edit.
          </p>
          <div className="mt-6 overflow-hidden rounded-[2rem] border border-[#18eef1]/30 bg-white/[0.04] shadow-[0_20px_70px_rgba(24,238,241,.14)]">
            <iframe
              title="AI Wave Check Toolkit Notion Workspace"
              src={TOOLKIT_NOTION_EMBED_SRC}
              width="100%"
              height={600}
              loading="lazy"
              allowFullScreen
              className="block h-[600px] w-full border-0 bg-white"
            />
          </div>
        </section>

        <section className="mt-12" aria-labelledby="toolkit-start-title">
          <h2 id="toolkit-start-title" className="text-3xl font-black text-white">Three steps to get started</h2>
          <ol className="mt-6 grid gap-4">
            {TOOLKIT_START_STEPS.map((step, index) => (
              <li key={step.title} className="rounded-[1.6rem] border border-white/10 bg-white/[0.045] p-6">
                <div className="text-sm font-black tracking-[0.16em] text-[#c9a6ff]">Step {index + 1}</div>
                <h3 className="mt-2 text-2xl font-black text-white">{step.title}</h3>
                <p className="mt-2 leading-7 text-[#c5d5e4]">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-12 rounded-[2rem] border border-[#ffc14a]/25 bg-[#ffc14a]/8 p-7">
          <h2 className="text-2xl font-black text-white">When you want a closer look at lost leads</h2>
          <p className="mt-3 leading-7 text-[#d7e4ee]">
            The $197 Lead Leak Finder is a gentle next step when follow-up feels fuzzy. It looks at where inquiries arrive, how fast they get a reply, and where good people drift away.
          </p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <a
              href={LEAD_LEAK_FINDER_CHECKOUT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex font-black text-[#ffc14a]"
            >
              Get the $197 Lead Leak Finder →
            </a>
            <a href={LEAD_LEAK_EMAIL} className="inline-flex font-bold text-[#18eef1]">
              Email {CONTACT_EMAIL}
            </a>
          </div>
        </section>

        <p className="mt-10 text-sm text-[#8ea3b6]">
          Want another look at the offer? <Link to="/toolkit" className="font-bold text-[#18eef1]">Back to the toolkit page</Link>
        </p>
      </div>
    </main>
  );
}
