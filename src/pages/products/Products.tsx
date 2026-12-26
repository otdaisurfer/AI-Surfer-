import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import WaveHandlerVisual from "../../components/WaveHandlerVisual";
import walkthroughs from "./walkthroughs.json";
import ProductVisual from "../../components/ProductVisual";
import { SERVICE_OFFERS } from "../members/serviceOffers";

type FunnelEvent = {
  event: "products_view" | "offer_click" | "checkout_start" | "wave_check_start";
  offer?: string;
  price?: number;
};

function trackFunnelEvent(detail: FunnelEvent) {
  if (typeof window === "undefined") return;

  window.dispatchEvent(new CustomEvent("ai-surfer:funnel", { detail }));

  const dataLayer = (window as Window & { dataLayer?: Array<Record<string, unknown>> }).dataLayer;
  dataLayer?.push(detail);
}

type ProductCard = {
  slug: string;
  name: string;
  price: number;
  priceLabel: string;
  description: string;
  href: string;
  external: boolean;
  cta: string;
};

type Tier = {
  title: string;
  range: string;
  anchor: string;
  blurb: string;
  products: ProductCard[];
};

const PAID_SLUGS_BY_TIER: Record<string, string[]> = {
  "Audits & Reports": ["aeo-wave-audit", "ai-lead-leak-finder", "ai-opportunity-report"],
  "Build & Grow": [
    "wave-scout",
    "aeo-blueprint",
    "wave-starter",
    "automation-blueprint",
    "content-creator",
    "big-kahuna",
  ],
  "Systems & Scale": ["sales-rider", "customer-care-cove", "automation-architect"],
};

function formatPrice(price: number): string {
  return `$${price.toLocaleString("en-US")}`;
}

function paidProductCard(slug: string): ProductCard | null {
  const offer = SERVICE_OFFERS.find((item) => item.slug === slug);
  if (!offer) return null;
  return {
    slug: offer.slug,
    name: offer.name,
    price: offer.price,
    priceLabel: formatPrice(offer.price),
    description: offer.description,
    href: offer.checkoutUrl,
    external: true,
    cta: `Buy ${offer.name}`,
  };
}

const FREE_PRODUCTS: ProductCard[] = [
  {
    slug: "business-starter-kit",
    name: "Business Starter Kit",
    price: 0,
    priceLabel: "Free",
    description: "A friendly first step into practical AI, prompts, simple automation, and momentum.",
    href: "/wave-check",
    external: false,
    cta: "Start the free AI Wave Check",
  },
  {
    slug: "free-ai-wave-check",
    name: "Free AI Wave Check",
    price: 0,
    priceLabel: "Free",
    description: "Discover your first AI opportunity before choosing a service.",
    href: "/wave-check",
    external: false,
    cta: "Start the free AI Wave Check",
  },
];

const TIERS: Tier[] = [
  {
    title: "Free Entry",
    range: "$0",
    anchor: "free-entry",
    blurb: "Start here. Find your first AI opportunity before you spend a dollar.",
    products: FREE_PRODUCTS,
  },
  {
    title: "Audits & Reports",
    range: "$97–$297",
    anchor: "audits-reports",
    blurb: "See clearly where leads, visibility, and follow-up are slipping — and what to fix first.",
    products: PAID_SLUGS_BY_TIER["Audits & Reports"]
      .map(paidProductCard)
      .filter((card): card is ProductCard => card !== null),
  },
  {
    title: "Build & Grow",
    range: "$497–$997",
    anchor: "build-grow",
    blurb: "Turn the findings into working systems: lead discovery, visibility roadmaps, content, and strategy.",
    products: PAID_SLUGS_BY_TIER["Build & Grow"]
      .map(paidProductCard)
      .filter((card): card is ProductCard => card !== null),
  },
  {
    title: "Systems & Scale",
    range: "$1,497–$1,997",
    anchor: "systems-scale",
    blurb: "Full AI-assisted systems for sales, customer care, and connected workflows.",
    products: PAID_SLUGS_BY_TIER["Systems & Scale"]
      .map(paidProductCard)
      .filter((card): card is ProductCard => card !== null),
  },
];

const TOTAL_PRODUCTS = TIERS.reduce((sum, tier) => sum + tier.products.length, 0);

const AUDIENCE = [
  "Restaurants",
  "Cleaning companies",
  "Roofers",
  "Salons",
  "Retailers",
  "Home services",
  "Wellness studios",
  "Local pros",
];

export default function Products() {
  const [query, setQuery] = useState("");
  const [activeTier, setActiveTier] = useState<string>("All");

  useEffect(() => {
    trackFunnelEvent({ event: "products_view" });
  }, []);

  const handleProductClick = (product: ProductCard) => {
    trackFunnelEvent({ event: "offer_click", offer: product.name, price: product.price });

    if (product.external) {
      trackFunnelEvent({ event: "checkout_start", offer: product.name, price: product.price });
    } else {
      trackFunnelEvent({ event: "wave_check_start", offer: product.name, price: product.price });
    }
  };

  const visibleTiers = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return TIERS.map((tier) => ({
      ...tier,
      products: tier.products.filter((product) => {
        if (activeTier !== "All" && tier.title !== activeTier) return false;
        if (!needle) return true;
        return (
          product.name.toLowerCase().includes(needle) ||
          product.description.toLowerCase().includes(needle)
        );
      }),
    })).filter((tier) => tier.products.length > 0);
  }, [query, activeTier]);

  const visibleCount = visibleTiers.reduce((sum, tier) => sum + tier.products.length, 0);

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      {/* Hero */}
      <section className="bg-gradient-to-b from-teal-950 via-cyan-950 to-slate-950 px-5 pb-14 pt-12">
        <div className="mx-auto max-w-5xl text-center">
          <img
            src="/images/brand/ai-surfer-christmas.svg"
            alt="Ocean Tide Drop AI Surfer"
            width={720}
            height={720}
            className="mx-auto w-full max-w-2xl"
          />
          <p className="mt-8 text-xs font-black uppercase tracking-[0.25em] text-cyan-300">
            Ocean Tide Drop · AI Surfer Products
          </p>
          <h1 className="mt-4 text-4xl font-black leading-tight md:text-6xl">
            AI systems for local service businesses,{" "}
            <span className="text-cyan-300">priced like a ladder.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-3xl text-lg leading-8 text-slate-300">
            Start free, then climb one rung at a time — audits and reports, builds that grow
            with you, and full systems when you are ready to scale. Every paid product checks
            out securely with Stripe.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/wave-check"
              onClick={() => trackFunnelEvent({ event: "wave_check_start" })}
              className="inline-flex rounded-full bg-rose-400 px-7 py-3 font-black text-slate-950 transition hover:bg-rose-300"
            >
              Start the free AI Wave Check
            </Link>
            <a
              href="#ladder"
              className="inline-flex rounded-full border border-cyan-300/50 px-7 py-3 font-black text-cyan-200 transition hover:bg-cyan-300/10"
            >
              Browse the ladder ↓
            </a>
          </div>

          {/* Ladder nav */}
          <nav aria-label="Product tiers" className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {TIERS.map((tier, index) => (
              <a
                key={tier.title}
                href={`#${tier.anchor}`}
                className="rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4 text-left transition hover:border-cyan-300/50 hover:bg-white/[0.07]"
              >
                <span className="text-xs font-black uppercase tracking-[0.2em] text-rose-300">
                  Rung {index + 1}
                </span>
                <span className="mt-1 block text-lg font-black">{tier.title}</span>
                <span className="mt-1 block text-sm font-bold text-cyan-300">{tier.range}</span>
              </a>
            ))}
          </nav>
        </div>
      </section>

      {/* Meet AI Fin & the Wave Handler */}
      <section className="px-5 py-14">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <h2 className="text-3xl font-black md:text-4xl">Meet AI Fin &amp; the Wave Handler</h2>
            <p className="mx-auto mt-4 max-w-3xl leading-8 text-slate-300">
              AI Fin helps you spot the opportunity hiding in your business. The Wave Handler
              helps you ride it — capturing leads, following up fast, and keeping the work
              flowing while you take care of customers.
            </p>
          </div>
          <div className="mt-8">
            <WaveHandlerVisual />
          </div>
        </div>
      </section>

      {/* Search + tier filters */}
      <section id="ladder" className="scroll-mt-8 px-5 pb-4">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <h2 className="text-3xl font-black">The product ladder</h2>
            <label className="block w-full max-w-sm">
              <span className="sr-only">Search products</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search products…"
                className="w-full rounded-full border border-white/15 bg-white/[0.05] px-5 py-3 text-white placeholder:text-slate-400 focus:border-cyan-300 focus:outline-none"
              />
            </label>
          </div>
          <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filter by tier">
            {["All", ...TIERS.map((tier) => tier.title)].map((title) => {
              const isActive = activeTier === title;
              return (
                <button
                  key={title}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveTier(title)}
                  className={
                    isActive
                      ? "rounded-full bg-cyan-300 px-5 py-2 font-black text-slate-950"
                      : "rounded-full border border-white/15 bg-white/[0.04] px-5 py-2 font-bold text-slate-200 transition hover:border-cyan-300/60 hover:text-cyan-200"
                  }
                >
                  {title}
                </button>
              );
            })}
          </div>
          <p className="mt-4 text-sm font-bold text-slate-400" aria-live="polite">
            Showing {visibleCount} of {TOTAL_PRODUCTS} products
          </p>
        </div>
      </section>

      {/* Tier sections */}
      <section className="px-5 pb-16">
        <div className="mx-auto max-w-6xl">
          {visibleTiers.length === 0 ? (
            <p className="mt-10 rounded-3xl border border-white/10 bg-white/[0.04] p-7 text-slate-300">
              No products match that search. Try a different word, or start with the free AI
              Wave Check and we will point you to the right rung.
            </p>
          ) : (
            visibleTiers.map((tier) => (
              <section key={tier.title} id={tier.anchor} className="mt-12 scroll-mt-8">
                <div className="mb-2 flex flex-col gap-1 md:flex-row md:items-end md:justify-between">
                  <h3 className="text-3xl font-black">{tier.title}</h3>
                  <span className="text-sm font-bold text-cyan-300">{tier.range}</span>
                </div>
                <p className="mb-6 max-w-3xl leading-7 text-slate-400">{tier.blurb}</p>
                <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                  {tier.products.map((product) => (
                    <article
                      key={product.slug}
                      className="flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04]"
                    >
                      <ProductVisual slug={product.slug} />
                      <div className="flex flex-grow flex-col p-7">
                        <p className="text-xs font-black uppercase tracking-[0.2em] text-rose-300">
                          {tier.title}
                        </p>
                        <h4 className="mt-2 text-2xl font-black">{product.name}</h4>
                        <div className="mt-3 text-4xl font-black text-cyan-300">
                          {product.priceLabel}
                        </div>
                        <p className="mt-4 flex-grow leading-7 text-slate-300">
                          {product.description}
                        </p>
                        <a href={`/products/${product.slug}`} className="mt-4 font-semibold text-cyan-200 underline" aria-label={`Watch how ${product.name} works`}>Watch how it works</a>
                        {product.external ? (
                          <a
                            href={product.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => handleProductClick(product)}
                            className="mt-7 inline-flex justify-center rounded-full bg-cyan-300 px-6 py-3 font-black text-slate-950 transition hover:bg-cyan-200"
                          >
                            {product.cta}
                          </a>
                        ) : (
                          <Link
                            to={product.href}
                            onClick={() => handleProductClick(product)}
                            className="mt-7 inline-flex justify-center rounded-full bg-rose-400 px-6 py-3 font-black text-slate-950 transition hover:bg-rose-300"
                          >
                            {product.cta}
                          </Link>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-14">
        <h2 className="text-2xl font-black">More product walkthroughs</h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {walkthroughs.filter(item => !TIERS.some(tier => tier.products.some(card => card.slug === item.slug))).map(item =>
            <li key={item.slug}><a className="font-semibold text-cyan-200 underline" href={`/products/${item.slug}`}>{item.name}</a></li>
          )}
        </ul>
      </section>
      {/* How the ladder works */}
      <section className="bg-gradient-to-b from-slate-950 to-teal-950 px-5 py-14">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center text-3xl font-black md:text-4xl">How the ladder works</h2>
          <p className="mx-auto mt-4 max-w-3xl text-center leading-8 text-slate-300">
            You do not have to climb every rung. Start where the problem is clearest, and move
            up only when the next step earns its place.
          </p>
          <ol className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {TIERS.map((tier, index) => (
              <li
                key={tier.title}
                className="rounded-3xl border border-white/10 bg-white/[0.04] p-7"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-cyan-300 font-black text-slate-950">
                  {index + 1}
                </span>
                <h3 className="mt-4 text-xl font-black">{tier.title}</h3>
                <p className="mt-1 text-sm font-bold text-cyan-300">{tier.range}</p>
                <p className="mt-3 leading-7 text-slate-300">{tier.blurb}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Audience */}
      <section className="px-5 py-14">
        <div className="mx-auto max-w-6xl text-center">
          <h2 className="text-3xl font-black md:text-4xl">Built for local service businesses</h2>
          <p className="mx-auto mt-4 max-w-3xl leading-8 text-slate-300">
            If your customers call, message, and ask the same questions every week, there is a
            rung on this ladder with your name on it.
          </p>
          <ul className="mt-8 flex flex-wrap justify-center gap-3">
            {AUDIENCE.map((item) => (
              <li
                key={item}
                className="rounded-full border border-cyan-300/30 bg-cyan-300/[0.06] px-5 py-2 font-bold text-cyan-100"
              >
                {item}
              </li>
            ))}
          </ul>

          <div className="mx-auto mt-14 max-w-3xl rounded-3xl border border-white/10 bg-white/[0.04] p-7 text-left text-slate-300">
            <h2 className="text-2xl font-black text-white">Not sure which wave fits?</h2>
            <p className="mt-3 leading-7">
              Use the free AI Wave Check first, then choose the smallest product that solves
              the clearest business problem.
            </p>
            <Link
              to="/wave-check"
              onClick={() => trackFunnelEvent({ event: "wave_check_start" })}
              className="mt-5 inline-flex font-black text-cyan-300"
            >
              Start the free AI Wave Check →
            </Link>
          </div>

          <p className="mt-12 text-sm font-bold text-slate-500">
            Ocean Tide Drop AI Surfer ·{" "}
            <a href="https://aisurfer.surf" className="text-cyan-300 hover:text-cyan-200">
              aisurfer.surf
            </a>
          </p>
        </div>
      </section>
    </main>
  );
}
