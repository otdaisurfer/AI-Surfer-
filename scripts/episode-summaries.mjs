/** Answer-first summaries for the highest-intent commercial episode pages. */
export const episodeSummaries = {
  "ai-visibility": [
    "If a customer asks ChatGPT, Gemini, Perplexity, or Google AI Overviews for a nearby recommendation, those tools can only mention a business they can find, understand, and trust. AI visibility is that practical problem. It is not a second website. It is whether your public pages state the business name, services, prices, location, and phone in language a person and a crawler can both read.",
    "Ocean Tide Drop AI SURFER is based in Charleston, SC 29414 — Charleston, South Carolina, not Charleston, West Virginia — and helps Charleston and US small businesses with this work. A shop can look finished to a visitor and still be hard for AI search to use if key facts appear only after JavaScript runs, or if the name, phone, and services do not match across the website and other listings.",
    "This episode is a short commercial about that gap. For a small business, the useful next step is to check whether the pages customers already visit answer the questions people actually ask. The Free AI Wave Check is $0 and asks five questions to find a first AI opportunity. If visibility is already the concern, the $97 AEO Wave Audit is the paid review of how the business appears in AI answers and which fixes to make first.",
    'Read <a href="/blog/charleston-small-business-chatgpt-google-ai-overviews/">how a Charleston, SC small business can get recommended by ChatGPT and Google AI Overviews</a>. Then open the <a href="/aeo-wave-audit">AEO Wave Audit</a> page for what the $97 review includes and how to get started.',
  ],
  "wave-check": [
    "The Free AI Wave Check is a $0, five-question starting point for a small business that wants a practical first use of AI. You answer what type of business you run, how big the team is, what takes up the most time each week, where opportunities slip away, and what you want AI to improve first. The check does not crawl your website. It uses those answers to produce an AI Opportunity Score and a recommended first step.",
    "Ocean Tide Drop AI SURFER offers this free check from Charleston, SC 29414 for Charleston and US small businesses. It is useful when the owner is stretched thin and does not yet know whether the first job is finding leads, following up, creating content, handling customer questions, or taking repetitive work off the team. A busy local shop can use the score to pick one next move instead of buying a large AI project.",
    "This episode introduces that free check. After the five questions, paid options stay separate. The $97 AEO Wave Audit is the deeper visibility review when the question is how the business appears in AI answers. The $197 Lead Leak Review looks at lead capture and follow-up. Start with the free check if you are still choosing a first step.",
    'Read <a href="/blog/what-is-an-aeo-check/">what an AEO check is and how to see if ChatGPT and AI search can find your small business</a>. If you already want the paid visibility review, open the <a href="/aeo-wave-audit">AEO Wave Audit</a> page.',
  ],
  "lead-leaks": [
    "A lead leak is a missed inquiry: a call, form, text, or message that never gets a timely reply or a clear next step. For a small business, the leak is often ordinary. Someone asks for a quote after hours, the message sits in one inbox, and the customer books with whoever answered first. The website can look fine while follow-up still fails.",
    "Ocean Tide Drop AI SURFER helps Charleston, SC and US small businesses find those gaps. This episode, Where Leads Slip Away, is about that follow-up problem. The free Lead Leak Finder on the homepage is a guided check for gaps in lead capture and follow-up. The paid $197 Lead Leak Review looks at where inquiries arrive, how quickly they get a response, and where prospects disappear, then names what to fix first.",
    "Lead leaks and AI visibility are related but not the same. A business can be easy to find and still lose the people who reach out. Start with the Free AI Wave Check at $0 if you need a first AI opportunity. If the pain is missed follow-up, use the Lead Leak Finder or the $197 Lead Leak Review. If the pain is not showing up in AI answers, the $97 AEO Wave Audit is the visibility review.",
    'Read <a href="/blog/what-does-an-aeo-audit-include-and-cost/">what an AEO audit includes and what it costs</a> when visibility is the question. Open the <a href="/aeo-wave-audit">AEO Wave Audit</a> page for the $97 review, or call or text (843) 870-4590.',
  ],
  "offer-ladder": [
    "Small businesses usually need a clear ladder, not a pile of AI tools. Ocean Tide Drop AI SURFER publishes that ladder in plain prices: the Free AI Wave Check is $0, the AEO Wave Audit is $97, the Lead Leak Review is $197, Wave Starter is $497, Wave Builder is $1,997, Tsunami Growth is $3,997, and membership is $17 a month. The useful move is to start with the smallest step that matches the problem.",
    "This episode, The AI SURFER Offers, walks through that public offer set. The free check is the first look. The $97 AEO Wave Audit is the paid visibility review when you need to know how the business appears in AI answers. Wave Starter is a focused implementation sprint. Wave Builder and Tsunami Growth are larger strategy and implementation packages that currently start with a strategy call. Founder Shannon works with Charleston, SC and US small businesses from Charleston, SC 29414.",
    "If you are comparing cost, read the dedicated pages before you buy. The pricing page lists the packages. The services page lists one-time reviews and optional support. Implementation is separate from a report. No offer guarantees that ChatGPT or Google AI Overviews will recommend the business.",
    'Read <a href="/blog/what-does-an-aeo-audit-include-and-cost/">what an AEO audit includes and what it costs</a>. Then open the <a href="/aeo-wave-audit">AEO Wave Audit</a> page if the $97 visibility review is the step you want to understand first.',
  ],
  "busy-shop": [
    "A busy shop loses time in ordinary places: unanswered questions, repeated admin, content that never gets written, and follow-up that waits until the rush is over. The owner does not need a giant AI project. The owner needs one practical first use of AI that fits the week they actually have.",
    "This episode, The Busy Shop, is about that everyday load. Ocean Tide Drop AI SURFER works with Charleston, SC and US small businesses that want practical AI, not hype. The Free AI Wave Check is the $0 starting point: five questions about the business, the team, the weekly time drain, missed opportunities, and the first thing the owner wants AI to improve. The result is an AI Opportunity Score and a recommended first step.",
    "If the shop is hard to find when customers ask an AI assistant for a recommendation, visibility is a separate problem from a busy counter. The $97 AEO Wave Audit reviews how the business appears in AI answers and names the first fixes. If inquiries arrive and then stall, the $197 Lead Leak Review looks at capture and follow-up. Start with the free check when you are not sure which problem is costing the most.",
    'Read <a href="/blog/charleston-small-business-chatgpt-google-ai-overviews/">how a Charleston, SC small business can get recommended by ChatGPT and Google AI Overviews</a>. Open the <a href="/aeo-wave-audit">AEO Wave Audit</a> page when you want the $97 visibility review.',
  ],
};

export function episodeSummaryHtml(slug) {
  const paragraphs = episodeSummaries[slug];
  if (!paragraphs) return "";
  return `\n      <h2>What this means for small businesses</h2>\n${paragraphs.map((paragraph) => `      <p>${paragraph}</p>`).join("\n")}`;
}

export function episodeSummaryWordCount(slug) {
  const paragraphs = episodeSummaries[slug] ?? [];
  return paragraphs
    .join(" ")
    .replace(/<[^>]+>/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}
