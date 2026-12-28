export const TOOLKIT_NAME = "AI Wave Check Toolkit";
export const TOOLKIT_PAGE_COUNT = 20;
export const TOOLKIT_PROMPT_COUNT = 12;
export const TOOLKIT_TEMPLATE_COUNT = 6;
export const TOOLKIT_FOLLOW_UP_TOUCHES = 4;
export const TOOLKIT_PDF_HREF = "/downloads/AI-Wave-Check-Toolkit-and-Visibility-Report.pdf";
export const TOOLKIT_COVER_SRC = "/images/aifin-toolkit-cover.jpg";
export const TOOLKIT_COVER_ALT = "AI Fin, a smiling dolphin in gold headphones, surfing a turquoise wave at sunset";
export const TOOLKIT_NOTION_HREF = "https://fossil-carob-411.notion.site/4353390315fe811e91e6f72e156959d3";
export const TOOLKIT_NOTION_EMBED_SRC = "https://fossil-carob-411.notion.site/ebd//4353390315fe811e91e6f72e156959d3";
export const LEAD_LEAK_FINDER_HREF = "/#lead-leak-finder";
export const CONTACT_EMAIL = "oceantidedropservice@gmail.com";
export const LEAD_LEAK_EMAIL = `mailto:${CONTACT_EMAIL}`;
export const TOOLKIT_CHECKOUT_URL = "/toolkit/checkout";
export const TOOLKIT_STRIPE_URL = "https://buy.stripe.com/14AeVd0hl7lg5aO9ZZ4gg0z";
export const TOOLKIT_PRICE = 67;
export const AEO_WAVE_AUDIT_PRICE = 97;
export const LEAD_LEAK_FINDER_PRICE = 197;
export const LEAD_LEAK_FINDER_CHECKOUT_URL = "https://buy.stripe.com/cNi4gz1lp9to46K2xx4gg0c";

export const TOOLKIT_OFFER = {
  id: "essential",
  name: TOOLKIT_NAME,
  priceLabel: "$67",
  price: TOOLKIT_PRICE,
  href: TOOLKIT_CHECKOUT_URL,
  cta: "Get the $67 AI Wave Check Toolkit",
  note: "The 20-page PDF and interactive Notion workspace, ready the moment you check out.",
} as const;

export const TOOLKIT_OFFERS = [TOOLKIT_OFFER] as const;

export const TOOLKIT_SECTIONS = [
  {
    title: "60-Minute Quick Start & Implementation Checklist",
    text: "A friendly first hour so you know what to open, what to check, and what to ship today.",
  },
  {
    title: "12 Copy-Paste Small-Business AI Prompts",
    text: "Prompts you can paste in and use right away. No prompt class required.",
  },
  {
    title: "6 AI Fin Lead Follow-Up & Content Templates",
    text: "Ready-to-adapt messages and posts in AI Fin’s warm coastal voice.",
  },
  {
    title: "4-Touch Lead Nurture Sequence (Email + DM/SMS)",
    text: "Four friendly follow-ups so good leads do not go quiet.",
  },
  {
    title: "$197 Lead Leak Finder Bridge & Next Steps",
    text: "A clear bridge to a hands-on review when you want help finding where leads slip away.",
  },
] as const;

export const TOOLKIT_START_STEPS = [
  {
    title: "Download the PDF",
    text: "Save the 20-page toolkit and start with the 60-minute quick start.",
  },
  {
    title: "Duplicate your Notion workspace",
    text: "Open the workspace, then click Duplicate in Notion so you keep a personal copy.",
  },
  {
    title: "Take the first small wave",
    text: "Use one prompt and one follow-up message today.",
  },
] as const;

export const TOOLKIT_INCLUDES = [
  {
    title: "12 Copy-and-Paste AI Prompts",
    detail: "tuned for small-business follow-up, busy-season support, visibility/AEO, and daily admin",
  },
  {
    title: "60-Minute Implementation Checklist",
    detail: "with exact order of operations and zero tech overwhelm",
  },
  {
    title: "6 AI Fin Lead Follow-Up & Content Templates",
    detail: "ready to drop into email, SMS, or DMs",
  },
  {
    title: "4-Touch Plug-and-Play Nurture Sequence",
    detail: "to keep new inquiries warm automatically",
  },
] as const;
