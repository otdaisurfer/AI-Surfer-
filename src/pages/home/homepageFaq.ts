export type HomepageFaqLink = {
  href: string;
  label: string;
};

export type HomepageFaq = {
  question: string;
  answer: string;
  links?: HomepageFaqLink[];
};

export const homepageFaqs: HomepageFaq[] = [
  {
    question: "What is AEO (Answer Engine Optimization)?",
    answer:
      "Answer Engine Optimization, or AEO, is the work of making a business easier for AI answer engines to find, understand, and cite. Ocean Tide Drop AI SURFER helps Charleston small businesses show up in tools such as ChatGPT, Gemini, Perplexity, and Google AI Overviews with clear pages, consistent details, and direct answers.",
  },
  {
    question: "How much does an AEO audit cost?",
    answer:
      "Ocean Tide Drop AI SURFER's AI Surfer Wave Audit is a one-time $97. It includes a personalized 100-point AEO analysis, six AI visibility categories, your top three visibility gaps, a 10-question Customer Question Map, Biggest Wave analysis, a 30-Day Wave Plan, and a personalized AI Surfer recommendation. The Free AI Wave Check at /wave-check costs nothing.",
    links: [
      {
        href: "/blog/what-does-an-aeo-audit-include-and-cost/",
        label: "What an AEO audit includes, and what it costs",
      },
      {
        href: "/blog/charleston-small-business-chatgpt-google-ai-overviews/",
        label: "How a Charleston, SC small business can get recommended by ChatGPT",
      },
    ],
  },
  {
    question: "Do you work with businesses outside Charleston?",
    answer:
      "Yes. Ocean Tide Drop AI SURFER is based in Charleston, South Carolina, and helps small businesses in Charleston and beyond. You can use the free AI Wave Check or the $97 AI Surfer Wave Audit to find a practical first step with AI, improve visibility in AI search and answer engines, and recover missed leads.",
  },
  {
    question: "What is the free AI Wave Check?",
    answer:
      "The Free AI Wave Check is a no-cost starting point at /wave-check. You answer five quick questions about your business and get an AI Opportunity Score™ plus a recommended AI Surfer agent. It points to a practical first move, whether that is leads, follow-up, content, customer care, or automation.",
  },
  {
    question: "How long until my business shows up in AI answers?",
    answer:
      "There is no guaranteed timeline. AI answers depend on readable pages, matching business details, and content that answers customer questions clearly. The $97 AI Surfer Wave Audit names the visibility gaps to fix first. Ocean Tide Drop AI SURFER does not promise when ChatGPT, Gemini, Perplexity, or Google AI Overviews will cite your business.",
    links: [
      {
        href: "/blog/charleston-small-business-chatgpt-google-ai-overviews/",
        label: "A practical AEO playbook for Charleston, SC small businesses",
      },
      {
        href: "/blog/what-does-an-aeo-audit-include-and-cost/",
        label: "What an AEO audit includes, and what it costs",
      },
    ],
  },
];

export function homepageFaqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: homepageFaqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function homepageFaqHead() {
  const json = JSON.stringify(homepageFaqJsonLd(), null, 2).split("<").join("\\u003c");
  return `<script type="application/ld+json">\n${json}\n    </script>`;
}
