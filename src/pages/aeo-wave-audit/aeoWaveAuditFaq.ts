export type AeoWaveAuditFaq = {
  question: string;
  answer: string;
};

export const AEO_WAVE_AUDIT_URL = "https://aisurfer.surf/aeo-wave-audit";
export const AEO_WAVE_AUDIT_CHECKOUT_URL = "https://buy.stripe.com/eVq4gzaVZ350cDg5JJ4gg0a";

export const aeoWaveAuditFaqs: AeoWaveAuditFaq[] = [
  {
    question: "What does the $97 AEO Wave Audit include?",
    answer:
      "The AEO Wave Audit is a one-time $97 review. It includes a personalized 100-point AEO analysis, six detailed AI visibility categories, your top three visibility gaps, a 10-question Customer Question Map, Biggest Wave analysis, a 30-Day Wave Plan, and a personalized AI Surfer recommendation. Reports include recommendations; implementation is a separate step.",
  },
  {
    question: "Who is the AEO Wave Audit for?",
    answer:
      "It is for Charleston, SC small businesses and for US small businesses that want a written look at how they appear in AI answers. Ocean Tide Drop AI SURFER is based in Charleston, SC 29414. The audit is a fit when you already know visibility matters and you want the gaps named before you buy a larger implementation wave.",
  },
  {
    question: "How is the AEO Wave Audit different from the Free AI Wave Check?",
    answer:
      "The Free AI Wave Check costs $0. You answer five questions about your business and get an AI Opportunity Score plus a recommended first step. The AEO Wave Audit is the paid $97 visibility review: a 100-point AEO analysis, six AI visibility categories, the top three gaps, a Customer Question Map, and a 30-Day Wave Plan.",
  },
  {
    question: "How do I get started with the AEO Wave Audit?",
    answer:
      "You can buy the $97 AEO Wave Audit through the same Stripe checkout used on the pricing and services pages. If you are not sure yet, start with the Free AI Wave Check, compare packages on the pricing page, or call or text Shannon at (843) 870-4590.",
  },
  {
    question: "Does the AEO Wave Audit guarantee that ChatGPT will recommend my business?",
    answer:
      "No. No audit can guarantee a mention or citation, because AI tools decide which sources to use. The AEO Wave Audit shows where a business is hard to find, understand, or trust, and helps you decide what to fix first. Ocean Tide Drop AI SURFER does not promise when ChatGPT, Gemini, Perplexity, or Google AI Overviews will cite a business.",
  },
];

const areaServed = [
  {
    "@type": "City",
    name: "Charleston",
    containedInPlace: {
      "@type": "State",
      name: "South Carolina",
    },
  },
  {
    "@type": "Country",
    name: "United States",
  },
];

export function aeoWaveAuditFaqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${AEO_WAVE_AUDIT_URL}#faq`,
    url: AEO_WAVE_AUDIT_URL,
    mainEntity: aeoWaveAuditFaqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function aeoWaveAuditServiceJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${AEO_WAVE_AUDIT_URL}#service`,
    name: "AEO Wave Audit",
    description:
      "Personalized 100-point AEO analysis with six detailed AI visibility categories, top three visibility gaps, a 10-question Customer Question Map, Biggest Wave analysis, a 30-Day Wave Plan, and a personalized AI Surfer recommendation.",
    url: AEO_WAVE_AUDIT_URL,
    provider: {
      "@id": "https://aisurfer.surf/#organization",
    },
    areaServed,
    offers: {
      "@type": "Offer",
      price: "97",
      priceCurrency: "USD",
      url: AEO_WAVE_AUDIT_URL,
      availability: "https://schema.org/InStock",
      seller: {
        "@id": "https://aisurfer.surf/#organization",
      },
    },
  };
}

function jsonLdHead(data: unknown) {
  const json = JSON.stringify(data, null, 2).replaceAll("<", "\\u003c");
  return `<script type="application/ld+json">\n${json}\n    </script>`;
}

export function aeoWaveAuditHead() {
  return `${jsonLdHead(aeoWaveAuditServiceJsonLd())}\n    ${jsonLdHead(aeoWaveAuditFaqJsonLd())}`;
}
