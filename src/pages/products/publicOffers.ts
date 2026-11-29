import { getServiceOffer } from "../members/serviceOffers";

const AEO_GEO_AUDIT_URL = "https://buy.stripe.com/eVq4gzaVZ350cDg5JJ4gg0a";
const WAVE_STARTER_URL = "https://buy.stripe.com/aFa8wP7JN3500Uy1tt4gg0b";
const STRATEGY_CALL_URL = "https://calendly.com/oceantidedrop/ai-surfer-business-ai-consultation";

export const PRICING_OFFERS = [
  {
    title: "AEO + GEO Wave Audit",
    slug: "aeo-wave-audit",
    price: "$97",
    priceValue: 97,
    text: "See how your business appears across AI answers, generative search, and traditional search—and get the clearest visibility fixes to make first.",
    cta: "Get My AEO + GEO Audit",
    href: AEO_GEO_AUDIT_URL,
    kind: "checkout" as const,
    featured: true,
  },
  {
    title: "Wave Starter",
    slug: "wave-starter",
    price: "$497",
    priceValue: 497,
    text: "A focused implementation sprint to turn your clearest AI opportunity into a working business system.",
    cta: "Buy Wave Starter",
    href: WAVE_STARTER_URL,
    kind: "checkout" as const,
  },
  // NOTE: Wave Builder ($1,997) and Tsunami Growth ($3,997) have no buy path yet —
  // no Stripe payment links exist for them. Do not point these at a checkout URL
  // until the links are created in Stripe, and do not activate them until the SC
  // retail license + sales-tax setup is done (SC tax gate). Strategy call for now.
  {
    title: "Wave Builder",
    slug: "wave-builder",
    price: "$1,997",
    priceValue: 1997,
    text: "A larger build for businesses ready to connect AI visibility, lead flow, follow-up, and automation into one practical growth system.",
    cta: "Request a Strategy Call",
    href: STRATEGY_CALL_URL,
    kind: "strategy" as const,
  },
  {
    title: "Tsunami Growth",
    slug: "tsunami-growth",
    price: "$3,997",
    priceValue: 3997,
    text: "Strategy plus deeper implementation for businesses that need multiple AI systems working together across the customer journey.",
    cta: "Talk With AI Surfer",
    href: STRATEGY_CALL_URL,
    kind: "strategy" as const,
  },
];


const copy: Record<string, { includes: string[]; timing: string }> = {
  "aeo-wave-audit": { includes: ["A 100-point analysis across six AI visibility categories", "Your three biggest visibility gaps and a 10-question Customer Question Map", "A 30-day action plan and personalized recommendation"], timing: "A delivery date is not published. Ask us for an estimate before buying. The 30-day plan describes what to do after the audit, not how long delivery takes." },
  "wave-starter": { includes: ["Focused implementation for one priority AI opportunity", "Priority setup and a clear launch path"], timing: "Ask for the estimated schedule before buying. Timing depends on the workflow and access required." },
  "wave-builder": { includes: ["Strategy call to identify the work and agree on priorities", "A larger implementation that can connect visibility, lead flow, follow-up and automation"], timing: "We confirm scope and timing on the strategy call before any implementation is agreed." },
  "tsunami-growth": { includes: ["Strategy call to map the customer journey and identify the work", "Deeper implementation designed for multiple AI systems"], timing: "We confirm scope, dependencies and timing on the strategy call before any implementation is agreed." },
  "ai-lead-leak-finder": { includes: ["A review of lead capture, responses and follow-up", "Written findings about the gaps to fix first", "A 30-minute video consultation"], timing: "A delivery date for the findings is not published. Ask us for timing before buying." },
};

const free: Record<string, { title: string; text: string; includes: string[]; timing: string; href: string; cta: string }> = {
  "free-ai-wave-check": { title: "Free AI Wave Check", text: "Find the first AI opportunity worth acting on.", includes: ["Five quick questions about your business", "An AI Opportunity Score and practical first recommendation"], timing: "Your result appears after you answer the questions.", href: "/wave-check", cta: "Start the free AI Wave Check" },
  "business-starter-kit": { title: "Business Starter Kit", text: "A friendly first step into practical AI, prompts and simple automation.", includes: ["Start with a free AI Wave Check to find a practical first step. A separate kit download is not listed."], timing: "The Wave Check is available now. Ask us about separate kit materials.", href: "/wave-check", cta: "Start the free AI Wave Check" },
};

export function getPublicOffer(slug: string) {
  const tier = PRICING_OFFERS.find((offer) => offer.slug === slug);
  const service = getServiceOffer(slug);
  const freeOffer = Object.prototype.hasOwnProperty.call(free, slug) ? free[slug] : undefined;
  const detail = Object.prototype.hasOwnProperty.call(copy, slug) ? copy[slug] : undefined;
  if (tier) return { ...tier, includes: detail.includes, timing: detail.timing };
  if (freeOffer) return { ...freeOffer, slug, price: "Free", priceValue: 0, kind: "free" as const };
  if (slug === "prompt-architect") return {
    slug, title: "Prompt Architect", text: "Build clearer, more useful AI prompts for repeatable business tasks.",
    includes: ["Guidance for structuring prompts around a task, relevant context and an expected output"],
    timing: "Public access is not listed. Contact us to ask about availability.",
    price: "Ask about availability", priceValue: 0, href: "/contact", cta: "Ask about Prompt Architect", kind: "contact" as const,
  };
  if (!service) return null;
  return {
    slug, title: service.name, text: service.description,
    price: `$${service.price.toLocaleString("en-US")}`, priceValue: service.price,
    cta: `Continue to checkout for ${service.name}`,
    href: service.checkoutUrl, kind: "checkout" as const,
    includes: detail?.includes ?? [service.description],
    timing: detail?.timing ?? "A delivery date is not published. Ask AI SURFER for the scope and estimated turnaround before buying.",
  };
}

export function productDetailsPath(slug: string) {
  return `/products/${slug}`;
}
