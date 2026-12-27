export type ContactFaq = {
  question: string;
  answer: string;
};

export const contactFaqs: ContactFaq[] = [
  {
    question: "How soon will I hear back?",
    answer:
      "Shannon replies within 1 business day. If it is faster to talk, call or text (843) 870-4590 or email oceantidedropservice@gmail.com.",
  },
  {
    question: "What does the $97 AEO Wave Audit include?",
    answer:
      "The AEO Wave Audit is a one-time $97 visibility review. It includes a personalized 100-point AEO analysis, six AI visibility categories, your top three visibility gaps, a 10-question Customer Question Map, Biggest Wave analysis, a 30-Day Wave Plan, and a personalized AI Surfer recommendation.",
  },
  {
    question: "How is the Free AI Wave Check different from paid services?",
    answer:
      "The Free AI Wave Check costs $0 and asks five questions to find a practical first use of AI. Paid options start with the $97 AEO Wave Audit for AI visibility and the $197 Lead Leak Review for lead capture and follow-up. Implementation packages are listed on the pricing page.",
  },
  {
    question: "How can I reach Ocean Tide Drop AI SURFER?",
    answer:
      "Use the form on this page, call or text (843) 870-4590, or email oceantidedropservice@gmail.com. Ocean Tide Drop AI SURFER is based in Charleston, SC 29414 and works with Charleston, SC and US small businesses.",
  },
];

export function contactFaqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": "https://aisurfer.surf/contact#faq",
    url: "https://aisurfer.surf/contact",
    mainEntity: contactFaqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function contactFaqHead() {
  const json = JSON.stringify(contactFaqJsonLd(), null, 2).replaceAll("<", "\\u003c");
  return `<script type="application/ld+json">\n${json}\n    </script>`;
}
