import { BookOpen, Mail, Waves } from "lucide-react";
import { TOOLKIT_SUPPORT_MAILTO, TOOLKIT_SUPPORT_EMAIL } from "./constants";
import ToolkitPaidDownload from "./ToolkitPaidDownload";
import { usePageMeta } from "./usePageMeta";

export const TOOLKIT_DOWNLOAD_PDF_NAME = "AI-Wave-Check-Toolkit.pdf";
// Workspace access must be verified independently; never publish a paid page URL.
export const TOOLKIT_DOWNLOAD_LEAD_LEAK_HREF = "/products/ai-lead-leak-finder";
export const TOOLKIT_DOWNLOAD_HELP_EMAIL = TOOLKIT_SUPPORT_MAILTO;

const QUICK_START = [
  {
    title: "Match your score",
    text: "Find your Wave Check result in the table on page 3.",
  },
  {
    title: "Pick one ready-made piece",
    text: "Try one of 12 prompts, 2 bonus prompts or 6 social templates.",
  },
  {
    title: "Plan your first hour",
    text: "Use the 60-minute roadmap on page 5. See page 22 for the 5-touch follow-up sequence.",
  },
] as const;

export default function ToolkitDownload() {
  usePageMeta({
    title: "Secure AI Wave Check Toolkit access | Ocean Tide Drop AI SURFER",
    description: "Verify your purchase to access the 28-page Toolkit and request private workspace access.",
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
          Access your AI Wave Check Toolkit
        </h1>
        <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-300">
          Sign in to verify your existing purchase and download your guide. Already paid? You do not need to pay again.
        </p>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <article className="flex flex-col rounded-[2rem] border border-cyan-300 bg-gradient-to-br from-cyan-300/15 via-slate-950/80 to-teal-300/10 p-6 shadow-[0_0_48px_rgba(45,212,191,.18)] md:p-8" aria-labelledby="toolkit-pdf-title">
            <div className="inline-flex w-fit rounded-full bg-cyan-300 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-slate-950">
              Primary · Verified buyer download
            </div>
            <h2 id="toolkit-pdf-title" className="mt-5 text-3xl font-black leading-tight">
              Download the 28-Page Toolkit PDF
            </h2>
            <p className="mt-3 flex-grow text-sm leading-7 text-slate-200">
              Save the 28-page guide. Start with the table in Section 1 to match your result to a first step.
            </p>
            <ToolkitPaidDownload
              file="toolkit"
              fileName={TOOLKIT_DOWNLOAD_PDF_NAME}
              label="Download the 28-Page Toolkit PDF"
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-cyan-300 to-teal-300 px-6 py-4 text-center text-base font-black text-slate-950 shadow-[0_10px_30px_rgba(45,212,191,.28)] transition hover:brightness-110"
            />
          </article>

          <article className="flex flex-col rounded-[2rem] border border-white/10 bg-slate-900/80 p-6 shadow-2xl md:p-8" aria-labelledby="toolkit-notion-title">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-amber-200/30 bg-amber-100/10 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-amber-100">
              <BookOpen size={14} aria-hidden="true" />
              Notion workspace
            </div>
            <h2 id="toolkit-notion-title" className="mt-5 text-3xl font-black leading-tight">
              Request private Notion access
            </h2>
            <p className="mt-3 flex-grow text-sm leading-7 text-slate-300">
              Your purchased workspace remains part of your order. Contact support for verified private access; do not pay again.
            </p>
            <a
              href={TOOLKIT_DOWNLOAD_HELP_EMAIL}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full border border-amber-200/40 bg-amber-100/10 px-6 py-4 text-center text-base font-black text-amber-50 transition hover:bg-amber-100/20"
            >
              Request private Notion access
            </a>
          </article>
        </div>

        <section className="mt-12" aria-labelledby="toolkit-quick-start-title">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-cyan-300">What&apos;s inside</p>
          <h2 id="toolkit-quick-start-title" className="mt-3 text-3xl font-black md:text-4xl">
            What&apos;s inside &amp; 15-minute quick start
          </h2>
          <p className="mt-4 max-w-3xl leading-7 text-slate-300">
            You do not need to read all 28 pages before you do something useful. Give yourself about 15 minutes and take these three steps.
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
            $197 Lead Leak Review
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
            See the $197 Lead Leak Review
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
              {TOOLKIT_SUPPORT_EMAIL}
            </a>{" "}
            and I&apos;ll point you to the right page in the toolkit.
          </p>
        </footer>
      </div>
    </main>
  );
}
