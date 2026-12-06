import { Link } from "react-router-dom";
import { useEffect } from "react";
import WaveHandlerVisual from "../../components/WaveHandlerVisual";
import { getPublicOffer, productDetailsPath } from "./publicOffers";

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
  name: string;
  price: number;
  priceLabel: string;
  description: string;
  href: string;
  cta: string;
};

const GROUP_RANGES: Record<string, string> = {
  "Free Entry": "$0",
  "Audits & Reports": "$97–$297",
  "Build & Grow": "$497–$997",
  "Systems & Scale": "$1,497–$1,997",
  "Consult-first Packages": "$1,997–$3,997",
  "Tools": "Ask about availability",
};

const SLUGS_BY_GROUP: Record<string, string[]> = {
  "Audits & Reports": ["aeo-wave-audit", "ai-lead-leak-finder", "ai-opportunity-report"],
  "Build & Grow": ["wave-starter", "wave-scout", "aeo-blueprint", "automation-blueprint", "content-creator", "big-kahuna"],
  "Systems & Scale": ["sales-rider", "customer-care-cove", "automation-architect"],
  "Consult-first Packages": ["wave-builder", "tsunami-growth"],
  "Tools": ["prompt-architect"],
};

function offerCard(slug: string): ProductCard | null {
  const offer = getPublicOffer(slug);
  if (!offer) return null;
  return {
    name: offer.title,
    price: offer.priceValue,
    priceLabel: offer.price,
    description: offer.text,
    href: productDetailsPath(slug),
    cta: `View ${offer.title} details`,
  };
}

const FREE_PRODUCTS: ProductCard[] = [
  {
    name: "Business Starter Kit",
    price: 0,
    priceLabel: "Free",
    description: "A friendly first step into practical AI, prompts, simple automation, and momentum.",
    href: productDetailsPath("business-starter-kit"),
    cta: "View Business Starter Kit details",
  },
  {
    name: "Free AI Wave Check",
    price: 0,
    priceLabel: "Free",
    description: "Discover your first AI opportunity before choosing a service.",
    href: productDetailsPath("free-ai-wave-check"),
    cta: "View Free AI Wave Check details",
  },
];

const GROUPS: { title: string; products: ProductCard[] }[] = [
  { title: "Free Entry", products: FREE_PRODUCTS },
  ...Object.entries(SLUGS_BY_GROUP).map(([title, slugs]) => ({
    title,
    products: slugs.map(offerCard).filter((card): card is ProductCard => card !== null),
  })),
];

export default function Products() {
  useEffect(() => {
    trackFunnelEvent({ event: "products_view" });
  }, []);

  const handleProductClick = (product: ProductCard) => {
    trackFunnelEvent({ event: "offer_click", offer: product.name, price: product.price });
  };

  return (
    <main className="min-h-screen bg-slate-950 px-5 py-16 text-white">
      <section className="mx-auto max-w-6xl">
        <div className="text-center">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-300">Ocean Tide Drop AI SURFER</p>
          <h1 className="mt-3 text-5xl font-black md:text-6xl">AI Surfer Products</h1>
          <p className="mx-auto mt-5 max-w-3xl text-lg leading-8 text-slate-300">
            Explore what’s included, how timing is confirmed, and the next step for each offer.
          </p>
        </div>

        <WaveHandlerVisual />

        {GROUPS.map((group) => (
          <section key={group.title} className="mt-12">
            <div className="mb-6 flex flex-col gap-1 md:flex-row md:items-end md:justify-between">
              <h2 className="text-3xl font-black">{group.title}</h2>
              <span className="text-sm font-bold text-cyan-300">{GROUP_RANGES[group.title]}</span>
            </div>
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {group.products.map((product) => (
                <article key={product.name} className="flex flex-col rounded-3xl border border-white/10 bg-white/[0.04] p-7">
                  <h3 className="text-2xl font-black">{product.name}</h3>
                  <div className="mt-3 text-4xl font-black text-cyan-300">{product.priceLabel}</div>
                  <p className="mt-4 flex-grow leading-7 text-slate-300">{product.description}</p>
                  <Link
                      to={product.href}
                      onClick={() => handleProductClick(product)}
                      className="mt-7 inline-flex rounded-full bg-cyan-300 px-6 py-3 font-black text-slate-950"
                    >
                      {product.cta}
                    </Link>
                </article>
              ))}
            </div>
          </section>
        ))}

        <div className="mx-auto mt-12 max-w-3xl rounded-3xl border border-white/10 bg-white/[0.04] p-7 text-slate-300">
          <h2 className="text-2xl font-black text-white">Not sure which wave fits?</h2>
          <p className="mt-3 leading-7">Use the free AI Wave Check first, then choose the smallest product that solves the clearest business problem.</p>
          <Link
            to="/wave-check"
            onClick={() => trackFunnelEvent({ event: "wave_check_start" })}
            className="mt-5 inline-flex font-black text-cyan-300"
          >
            Start the free AI Wave Check →
          </Link>
        </div>
      </section>
    </main>
  );
}
