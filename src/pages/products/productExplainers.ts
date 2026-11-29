// Public dialogue only. Production cues live in docs/public-product-explainer-scripts.md.
const productExplainers: Readonly<Partial<Record<string, readonly [string, string]>>> = Object.freeze({
  "free-ai-wave-check": ["Where would AI actually help my business?", "Start with five quick questions about your business. You’ll see an opportunity score and a practical first step."],
  "business-starter-kit": ["Where should I start if I’m new to AI?", "Use the free Wave Check to find one practical place to begin. Ask the team if you’re looking for separate kit materials."],
  "aeo-wave-audit": ["When customers ask AI about businesses like yours, what does it find?", "We check six areas, identify three visibility gaps, and give you a customer-question map and a 30-day action plan. Ask us for a delivery estimate before checkout."],
  "ai-lead-leak-finder": ["Where are leads slipping away?", "We review how customers reach you and what happens next. You get written priorities and a 30-minute video consultation. Ask the team when to expect the findings."],
  "ai-opportunity-report": ["Which AI idea is worth trying first?", "Get a prioritized report of AI opportunities and recommended next steps for your business. Ask us what we need from you and when you can expect it."],
  "aeo-blueprint": ["What do I fix after I spot my visibility gaps?", "This roadmap helps you prioritize changes for AI search and answer engines. Ask about scope and timing before booking."],
  "automation-blueprint": ["Which busywork should I automate first?", "We map repetitive work into potential AI workflows and show how your tools could connect. Ask about scope and timing first."],
  "wave-starter": ["Can I start by fixing just one thing?", "Yes. Wave Starter focuses on one priority AI opportunity, with priority setup and a clear path to launch. Ask about the schedule before checkout."],
  "wave-scout": ["How can I find and qualify leads without the busywork?", "We scope a lead discovery and qualification workflow for your business. This is a done-for-you service, not membership access. Ask about the schedule."],
  "content-creator": ["How can we post consistently without starting from scratch?", "We build an AI-assisted content process for your business. Ask us which channels, assets and review steps fit your scope."],
  "sales-rider": ["How do I follow up without letting leads sit?", "Sales Rider helps build a system for responses, follow-up and nurturing. We confirm scope and timing before work begins."],
  "customer-care-cove": ["Can AI answer routine questions without losing the human touch?", "We help automate routine support and keep a person in the loop where they’re needed. Ask about the support channels and timing."],
  "automation-architect": ["Can those tools talk to each other?", "We connect workflows such as lead routing, CRM handoff and follow-up. We’ll first confirm which tools are in scope and how long the work may take."],
  "big-kahuna": ["What if I need a strategy before buying a build?", "Start with a focused strategy engagement and a practical growth roadmap. Implementation and paid advertising are separate. Ask about timing before buying."],
  "wave-builder": ["What if several pieces need to work together?", "Wave Builder can tie visibility, lead flow, follow-up and automation into one larger build. Book a strategy call to agree on scope and timing."],
  "tsunami-growth": ["What about multiple parts of the customer journey?", "We map the journey and plan deeper implementation across multiple AI systems. Start with a strategy call. Scope, dependencies and timing come before any agreement."],
  "prompt-architect": ["Can I get more consistent results from my AI prompts?", "Give the task, the right context, and the format you want back. Ask the team about Prompt Architect availability; no membership login is required to ask."],
});

export function getProductExplainer(slug: string): readonly [string, string] | undefined {
  return Object.prototype.hasOwnProperty.call(productExplainers, slug) ? productExplainers[slug] : undefined;
}
