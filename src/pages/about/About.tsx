export default function About() {
  return (
    <main className="min-h-screen bg-slate-950 px-5 py-16 text-white">
      <section className="mx-auto max-w-3xl">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-300">Ocean Tide Drop AI SURFER</p>
        <h1 className="mt-3 text-5xl font-black md:text-6xl">About AI Surfer 🌊</h1>
        <p className="mt-6 text-lg leading-8 text-slate-300">
          Ocean Tide Drop AI SURFER helps small businesses catch a bigger AI wave. Based in Charleston,
          South Carolina, we work with businesses that want practical AI — not hype: systems that find
          leads, follow up faster, and take repetitive work off the team&rsquo;s plate.
        </p>

        <h2 className="mt-10 text-3xl font-black">Founder Shannon and the mission</h2>
        <p className="mt-4 text-lg leading-8 text-slate-300">
          Shannon founded Ocean Tide Drop AI SURFER to give small businesses a practical path into AI.
          The mission is practical AEO and AI visibility for small businesses: clear pages, consistent
          business details, and direct answers so tools such as ChatGPT and Google AI Overviews can
          find, understand, and recommend the business.
        </p>
        <p className="mt-5 text-lg leading-8 text-slate-300">
          It starts with the free AI Wave Check. Answer five quick questions about your business and get
          an AI Opportunity Score™ plus a recommended AI Surfer agent — the practical first step for
          your biggest opportunity, whether that is finding new leads, following up, creating content,
          customer care, or automation.
        </p>

        <h2 className="mt-10 text-3xl font-black">Charleston, SC 29414 and service area</h2>
        <p className="mt-4 text-lg leading-8 text-slate-300">
          Ocean Tide Drop AI SURFER is based in Charleston, SC 29414 — Charleston, South Carolina, not
          Charleston, West Virginia. The business serves small businesses in Charleston, SC and small
          businesses across the United States that want practical AI visibility, lead follow-up, and
          implementation help.
        </p>

        <h2 className="mt-10 text-3xl font-black">Offers and prices</h2>
        <p className="mt-4 text-lg leading-8 text-slate-300">
          These are the current public offers from Ocean Tide Drop AI SURFER:
        </p>
        <ul className="mt-4 list-disc space-y-2 pl-6 text-lg leading-8 text-slate-300">
          <li>Free AI Wave Check — $0</li>
          <li>AEO Wave Audit — $97</li>
          <li>Lead Leak Review — $197</li>
          <li>Wave Starter — $497</li>
          <li>Wave Builder — $1,997</li>
          <li>Tsunami Growth — $3,997</li>
          <li>Membership — $17/mo</li>
        </ul>
        <p className="mt-5 text-lg leading-8 text-slate-300">
          From the free check, businesses can choose the implementation wave that fits: the AEO Wave Audit
          ($97), Wave Starter ($497), Wave Builder ($1,997), or Tsunami Growth ($3,997) — covering AI
          visibility, generative search, lead flow, follow-up, content, and automation. Compare packages
          on the <a href="/pricing" className="font-bold text-cyan-200 hover:text-white">pricing page</a> or
          review one-time services on the <a href="/services" className="font-bold text-cyan-200 hover:text-white">services page</a>.
        </p>

        <h2 className="mt-10 text-3xl font-black">Contact</h2>
        <p className="mt-4 text-lg leading-8 text-slate-300">
          Call or text <a href="tel:+18438704590" className="font-bold text-cyan-200 hover:text-white">(843) 870-4590</a>
          {" "}or email{" "}
          <a href="mailto:oceantidedropservice@gmail.com" className="font-bold text-cyan-200 hover:text-white">oceantidedropservice@gmail.com</a>.
        </p>

        <h2 className="mt-10 text-3xl font-black">AEO guides and source code</h2>
        <p className="mt-4 text-lg leading-8 text-slate-300">
          Read the local AEO guides:{" "}
          <a href="/blog/charleston-small-business-chatgpt-google-ai-overviews/" className="font-bold text-cyan-200 hover:text-white">
            How can a small business in Charleston get recommended by ChatGPT and Google AI Overviews?
          </a>
          {" "}and{" "}
          <a href="/blog/what-does-an-aeo-audit-include-and-cost/" className="font-bold text-cyan-200 hover:text-white">
            What does an AEO audit include, and what does it cost?
          </a>
          . The public website source is on{" "}
          <a href="https://github.com/otdaisurfer/AI-Surfer-" className="font-bold text-cyan-200 hover:text-white">
            GitHub
          </a>.
        </p>

        <p className="mt-8 text-lg leading-8 text-slate-300">
          One quick note: Ocean Tide Drop AI SURFER is not affiliated with the AISurf surf-forecast app or The AI Surfer (Tempe, AZ).
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <a
            href="/wave-check"
            className="rounded-3xl border border-cyan-300/25 bg-cyan-300/10 p-6 font-black text-cyan-100 transition hover:bg-cyan-300/20"
          >
            Start the free AI Wave Check →
          </a>
          <a
            href="/pricing"
            className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 font-black text-white transition hover:bg-white/10"
          >
            See the packages →
          </a>
          <a
            href="/services"
            className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 font-black text-white transition hover:bg-white/10"
          >
            Explore the services →
          </a>
          <a
            href="/contact"
            className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 font-black text-white transition hover:bg-white/10"
          >
            Get in touch →
          </a>
        </div>
      </section>
    </main>
  );
}
