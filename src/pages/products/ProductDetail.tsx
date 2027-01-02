import { useParams } from "react-router-dom";
import { getServiceOffer } from "../members/serviceOffers";
import NotFound from "../not-found/NotFound";
import { strategyCallUrl } from "../pricing/strategyCall";
import { TOOLKIT_OFFERS } from "../toolkit/constants";
import walkthroughs from "./walkthroughs.json";

type NextStep = { price: string; label: string; href: string };
function nextStep(slug: string): NextStep {
  const service = getServiceOffer(slug);
  if (service) return { price: "$" + service.price.toLocaleString("en-US"), label: "Buy " + service.name, href: service.checkoutUrl };
  switch (slug) {
    case "wave-builder":
    case "tsunami-growth":
      return { price: slug === "wave-builder" ? "$1,997" : "$3,997", label: "Book a strategy call", href: strategyCallUrl };
    case "business-starter-kit":
    case "free-ai-wave-check":
      return { price: "Free", label: "Start the free Wave Check", href: "/wave-check" };
    case "wave-check-toolkit": {
      const edition = TOOLKIT_OFFERS[0];
      return { price: edition.priceLabel, label: "Get the $67 toolkit", href: edition.href };
    }
    case "prompt-architect":
      return { price: "Member tool", label: "Open Prompt Architect", href: "/members/prompt-architect" };
    default:
      return { price: "Request availability", label: "Ask about this resource", href: "/contact" };
  }
}

export default function ProductDetail({ slug: slugProp }: { slug?: string } = {}) {
  const { slug: slugParam } = useParams();
  const slug = slugProp ?? slugParam;
  const product = walkthroughs.find(item => item.slug === slug);
  if (!product) return <NotFound />;
  const action = nextStep(product.slug);
  const media = "/videos/products/" + product.slug;
  const service = getServiceOffer(product.slug);
  const external = action.href.startsWith("https://");
  return <main className="min-h-screen bg-slate-950 px-5 py-8 text-white md:py-14">
    <div className="mx-auto max-w-5xl">
      <a href="/products" className="font-semibold text-cyan-200 underline">← All products</a>
      <div className="mt-8 grid items-center gap-7 md:grid-cols-2">
        <header>
          <p className="text-sm font-bold text-cyan-200">{product.category}</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight md:text-5xl">{product.name}</h1>
          <p className="mt-5 text-lg leading-8 text-slate-200">{service?.description ?? product.question}</p>
          <p className="mt-5 text-xl font-bold">{action.price}</p>
          <a className="mt-3 inline-flex min-h-12 items-center rounded-full bg-cyan-300 px-6 py-3 font-bold text-slate-950" href={action.href} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined} data-funnel-cta={product.slug === "ai-lead-leak-finder" ? "lead-leak-paid-review" : undefined}>{action.label}</a>
        </header>
        <video key={media} controls playsInline preload="none" poster={media + "/poster.jpg"} width="960" height="720" className="block w-full rounded-2xl bg-slate-900" aria-label={product.name + " walkthrough"}>
          <source src={media + "/video.mp4"} type="video/mp4" />
          <track kind="captions" srcLang="en" label="English" src={media + "/captions.vtt"} />
        </video>
      </div>
      <section className="mt-10 max-w-3xl border-t border-cyan-300/25 pt-7">
        <h2 className="text-2xl font-bold">How it works</h2>
        <p className="mt-4 leading-7 text-slate-200">{product.step}</p>
        <p className="mt-3 leading-7 text-slate-200">{product.outcome}</p>
      </section>
    </div>
  </main>;
}
