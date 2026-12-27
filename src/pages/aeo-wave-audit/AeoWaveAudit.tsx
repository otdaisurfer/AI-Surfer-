import { AEO_WAVE_AUDIT_CHECKOUT_URL, aeoWaveAuditFaqs } from "./aeoWaveAuditFaq";

export default function AeoWaveAudit() {
  return (
    <main className="min-h-screen bg-slate-950 px-5 py-16 text-white">
      <section className="mx-auto max-w-3xl">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-300">Ocean Tide Drop AI SURFER</p>
        <h1 className="mt-3 text-5xl font-black md:text-6xl">AEO Wave Audit</h1>
        <p className="mt-6 text-lg leading-8 text-slate-300">
          The AEO Wave Audit is a one-time $97 review from Ocean Tide Drop AI SURFER. It shows how a
          small business appears across AI answers, generative search, and traditional search, and it
          names the clearest visibility fixes to make first.
        </p>
        <p className="mt-5 text-lg leading-8 text-slate-300">
          Ocean Tide Drop AI SURFER is based in Charleston, SC 29414 — Charleston, South Carolina, not
          Charleston, West Virginia. The audit is for Charleston, SC small businesses and for US small
          businesses that want a written visibility review before a larger implementation wave.
        </p>

        <h2 className="mt-10 text-3xl font-black">What the $97 AEO Wave Audit includes</h2>
        <p className="mt-4 text-lg leading-8 text-slate-300">
          The AEO Wave Audit is a personalized 100-point AEO analysis. You receive:
        </p>
        <ul className="mt-4 list-disc space-y-2 pl-6 text-lg leading-8 text-slate-300">
          <li>Six detailed AI visibility categories</li>
          <li>Your top three visibility gaps</li>
          <li>A 10-question Customer Question Map</li>
          <li>Biggest Wave analysis</li>
          <li>A 30-Day Wave Plan</li>
          <li>A personalized AI Surfer recommendation</li>
        </ul>
        <p className="mt-5 text-lg leading-8 text-slate-300">
          Reports include recommendations. Implementation is a separate step. Optional monthly support
          is offered separately from this one-time $97 service.
        </p>

        <h2 className="mt-10 text-3xl font-black">Who the AEO Wave Audit is for</h2>
        <p className="mt-4 text-lg leading-8 text-slate-300">
          This review is for owners who want to know whether tools such as ChatGPT, Gemini, Perplexity,
          and Google AI Overviews can find, understand, and cite the business. It fits a Charleston, SC
          shop, contractor, clinic, or studio, and it also fits US small businesses outside Charleston
          that need the same clear visibility picture.
        </p>

        <h2 className="mt-10 text-3xl font-black">How it differs from the Free AI Wave Check</h2>
        <p className="mt-4 text-lg leading-8 text-slate-300">
          The{" "}
          <a href="/wave-check" className="font-bold text-cyan-200 hover:text-white">
            Free AI Wave Check
          </a>{" "}
          costs $0. You answer five questions about your business, team, time drains, missed
          opportunities, and first AI priority. You get an AI Opportunity Score and a recommended first
          step. It is a starting check, not a website crawl and not the paid visibility review.
        </p>
        <p className="mt-5 text-lg leading-8 text-slate-300">
          The AEO Wave Audit is the paid $97 step when you want the deeper AEO analysis: the 100-point
          score, six visibility categories, the top three gaps, the Customer Question Map, Biggest Wave
          analysis, and the 30-Day Wave Plan. Start with the free check if you are still choosing a
          first AI use. Choose the audit when AI visibility is already the question.
        </p>

        <h2 className="mt-10 text-3xl font-black">How to get started</h2>
        <p className="mt-4 text-lg leading-8 text-slate-300">
          Buy the AEO Wave Audit through the same Stripe checkout used on the{" "}
          <a href="/pricing" className="font-bold text-cyan-200 hover:text-white">pricing page</a>
          {" "}and{" "}
          <a href="/services" className="font-bold text-cyan-200 hover:text-white">services page</a>.
          You can also start with the Free AI Wave Check, read{" "}
          <a href="/blog/what-does-an-aeo-audit-include-and-cost/" className="font-bold text-cyan-200 hover:text-white">
            what an AEO audit includes and what it costs
          </a>
          , or call or text Shannon at{" "}
          <a href="tel:+18438704590" className="font-bold text-cyan-200 hover:text-white">(843) 870-4590</a>
          {" "}or email{" "}
          <a href="mailto:oceantidedropservice@gmail.com" className="font-bold text-cyan-200 hover:text-white">
            oceantidedropservice@gmail.com
          </a>.
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <a
            href={AEO_WAVE_AUDIT_CHECKOUT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-3xl border border-cyan-300/25 bg-cyan-300/10 p-6 font-black text-cyan-100 transition hover:bg-cyan-300/20"
          >
            Get the $97 AEO Wave Audit →
          </a>
          <a
            href="/wave-check"
            className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 font-black text-white transition hover:bg-white/10"
          >
            Start the free AI Wave Check →
          </a>
          <a
            href="/pricing"
            className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 font-black text-white transition hover:bg-white/10"
          >
            Compare packages →
          </a>
          <a
            href="/contact"
            className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 font-black text-white transition hover:bg-white/10"
          >
            Talk to Shannon →
          </a>
        </div>

        <section className="mt-12 grid gap-4 text-left" id="faq" aria-labelledby="aeo-wave-audit-faq-title">
          <h2 id="aeo-wave-audit-faq-title" className="text-3xl font-black">AEO Wave Audit questions</h2>
          {aeoWaveAuditFaqs.map((item) => (
            <article key={item.question} className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <h3 className="font-bold text-cyan-200">{item.question}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-100">{item.answer}</p>
            </article>
          ))}
        </section>
      </section>
    </main>
  );
}
