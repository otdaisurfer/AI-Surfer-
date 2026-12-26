import { BookOpen, Download, Mail, Waves } from "lucide-react";
import { CONTACT_EMAIL, LEAD_LEAK_EMAIL, LEAD_LEAK_FINDER_CHECKOUT_URL } from "./constants";
import { TOOLKIT_PDF_DOWNLOAD_HREF, TOOLKIT_PDF_FILE_NAME } from "./toolkitPdfAccess";
import { usePageMeta } from "./usePageMeta";
import { useToolkitPurchase } from "./useToolkitPurchase";

export const TOOLKIT_DOWNLOAD_PDF_HREF = TOOLKIT_PDF_DOWNLOAD_HREF;
export const TOOLKIT_DOWNLOAD_PDF_NAME = TOOLKIT_PDF_FILE_NAME;
export const TOOLKIT_DOWNLOAD_NOTION_HREF = "https://app.notion.com/p/4353390315fe81ac87e0e77e88964c35";
export const TOOLKIT_DOWNLOAD_LEAD_LEAK_HREF = LEAD_LEAK_FINDER_CHECKOUT_URL;
export const TOOLKIT_DOWNLOAD_HELP_EMAIL = LEAD_LEAK_EMAIL;

const QUICK_START = [
  {
    title: "Match your score",
    text: "Match your Wave Check score to the routing table on page 2.",
  },
  {
    title: "Pick one ready-made piece",
    text: "Pick one of the 12 plug-and-play prompts or 6 AI Fin follow-up templates.",
  },
  {
    title: "Walk the checklist",
    text: "Walk through the 60-minute implementation checklist.",
  },
] as const;

export default function ToolkitDownload() {
  useToolkitPurchase();
  usePageMeta({
    title: "You're in — your AI Wave Check Toolkit | Ocean Tide Drop AI SURFER",
    description: "Download the 20-page AI Wave Check Toolkit PDF and open the Notion toolkit. No giant AI project required.",
    robots: "noindex, nofollow",
  });

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-slate-950 text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_10%_0%,rgba(34,211,238,.22),transparent_34%),radial-gradient(circle_at_92%_8%,rgba(45,212,191,.16),transparent_28%),radial-gradient(circle_at_50%_100%,rgba(251,191,36,.1),transparent_26%)]"
      />
      <div className="relative mx-auto max-w-5xl px-5 py-14 md:px-8 md:py-16">
        <p className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.22em] text-cyan-300">
          <Waves size={16} aria-hidden="true" />
          Ocean Tide Drop AI SURFER
        </p>
        <h1 className="mt-4 max-w-4xl text-4xl font-black tracking-tight text-white md:text-6xl">
          You&apos;re in — here&apos;s your AI Wave Check Toolkit
        </h1>
        <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-300">
          Hi, it&apos;s AI Fin. Thanks for getting the $67 toolkit. Bookmark this page, or download the PDF now so you have it on your computer. It is a small, practical next step for a real small business. No giant AI project required.
        </p>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <article className="flex flex-col rounded-[2rem] border border-cyan-300 bg-gradient-to-br from-cyan-300/15 via-slate-950/80 to-teal-300/10 p-6 shadow-[0_0_48px_rgba(45,212,191,.18)] md:p-8" aria-labelledby="toolkit-pdf-title">
            <div className="inline-flex w-fit rounded-full bg-cyan-300 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-slate-950">
              Primary · Instant download
            </div>
            <h2 id="toolkit-pdf-title" className="mt-5 text-3xl font-black leading-tight">
              Download the 20-Page Toolkit PDF
            </h2>
            <p className="mt-3 flex-grow text-sm leading-7 text-slate-200">
              Save the 20-page guide first. Page 2 is the routing table that lines your Wave Check score up with the next thing to do.
            </p>
            <a
              href={TOOLKIT_DOWNLOAD_PDF_HREF}
              download={TOOLKIT_DOWNLOAD_PDF_NAME}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-cyan-300 to-teal-300 px-6 py-4 text-center text-base font-black text-slate-950 shadow-[0_10px_30px_rgba(45,212,191,.28)] transition hover:brightness-110"
            >
              <Download size={18} aria-hidden="true" />
              Download the 20-Page Toolkit PDF
            </a>
          </article>

          <article className="flex flex-col rounded-[2rem] border border-white/10 bg-slate-900/80 p-6 shadow-2xl md:p-8" aria-labelledby="toolkit-notion-title">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-amber-200/30 bg-amber-100/10 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-amber-100">
              <BookOpen size={14} aria-hidden="true" />
              Notion workspace
            </div>
            <h2 id="toolkit-notion-title" className="mt-5 text-3xl font-black leading-tight">
              Open the Notion Toolkit
            </h2>
            <p className="mt-3 flex-grow text-sm leading-7 text-slate-300">
              View it in the browser, or duplicate it into your own Notion workspace so you can check items off and keep your notes.
            </p>
            <a
              href={TOOLKIT_DOWNLOAD_NOTION_HREF}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full border border-amber-200/40 bg-amber-100/10 px-6 py-4 text-center text-base font-black text-amber-50 transition hover:bg-amber-100/20"
            >
              Open the Notion Toolkit
            </a>
          </article>
        </div>

        <section className="mt-12" aria-labelledby="toolkit-quick-start-title">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-cyan-300">What&apos;s inside</p>
          <h2 id="toolkit-quick-start-title" className="mt-3 text-3xl font-black md:text-4xl">
            What&apos;s inside &amp; 15-minute quick start
          </h2>
          <p className="mt-4 max-w-3xl leading-7 text-slate-300">
            You do not need to read all 20 pages before you do something useful. Give yourself about 15 minutes and take these three steps.
          </p>
          <ol className="mt-6 grid gap-4">
            {QUICK_START.map((step, index) => (
              <li key={step.title} className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
                <div className="text-sm font-black tracking-[0.16em] text-cyan-300">Step {index + 1}</div>
                <h3 className="mt-2 text-2xl font-black">{step.title}</h3>
                <p className="mt-2 leading-7 text-slate-300">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-12 rounded-[2rem] border border-amber-200/25 bg-amber-100/5 p-6 md:p-8" aria-labelledby="toolkit-next-step-title">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-amber-200">Optional next step</p>
          <h2 id="toolkit-next-step-title" className="mt-3 text-3xl font-black">
            $197 Lead Leak Finder Hands-On Review
          </h2>
          <p className="mt-3 max-w-3xl leading-7 text-slate-300">
            When follow-up feels fuzzy, this is a quiet next step: written findings plus a 30-minute video walkthrough of where inquiries slip away. The toolkit still works on its own.
          </p>
          <a
            href={TOOLKIT_DOWNLOAD_LEAD_LEAK_HREF}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex rounded-full border border-amber-200/40 bg-amber-100/10 px-6 py-3 font-black text-amber-50 transition hover:bg-amber-100/20"
          >
            See the $197 Lead Leak Finder Hands-On Review
          </a>
        </section>

        <footer className="mt-12 rounded-3xl border border-cyan-300/20 bg-slate-900/70 p-6">
          <h2 className="inline-flex items-center gap-2 text-xl font-black">
            <Mail size={18} aria-hidden="true" className="text-cyan-300" />
            Need a hand?
          </h2>
          <p className="mt-3 leading-7 text-slate-300">
            Email{" "}
            <a href={TOOLKIT_DOWNLOAD_HELP_EMAIL} className="font-bold text-cyan-300 hover:text-white">
              {CONTACT_EMAIL}
            </a>{" "}
            and I&apos;ll point you to the right page in the toolkit.
          </p>
        </footer>
      </div>
    </main>
  );
}
