import { readFile } from "node:fs/promises";

const site = "https://aisurfer.surf";
const brand = "Ocean Tide Drop AI SURFER";

export const publicPages = {
  services: [
    "AI Services",
    "Explore AI services for small businesses nationwide, including the $97 AEO Wave Audit and $197 Lead Leak Review. AI SURFER is based in Charleston, SC.",
    "AI Services for U.S. Small Businesses | AI SURFER",
  ],
  pricing: [
    "AI SURFER Pricing",
    "Compare AI SURFER pricing for small businesses nationwide, from the Free AI Wave Check and $67 AI Wave Check Toolkit to the $97 AEO Wave Audit and $497 Wave Starter. Based in Charleston, SC.",
    "AI Service Pricing for U.S. Small Businesses | AI SURFER",
  ],
  products: ["AI SURFER Products", "Explore AI SURFER tools and resources for small businesses."],
  "wave-check": [
    "Free AI Wave Check",
    "Free 5-question AI Wave Check for small businesses. Get your AI opportunity score, your biggest visibility or follow-up gap, and a clear first step in about 2 minutes.",
    "Free AI Wave Check: 5 Questions for Small Businesses | AI SURFER",
  ],
  about: [
    "About AI SURFER",
    "Meet founder Shannon and Ocean Tide Drop AI SURFER in Charleston, SC 29414. Practical AEO and AI visibility for Charleston, SC and US small businesses.",
    "About Ocean Tide Drop AI SURFER | Charleston, SC",
  ],
  "aeo-wave-audit": [
    "AEO Wave Audit",
    "The $97 AEO Wave Audit from Ocean Tide Drop AI SURFER shows Charleston, SC and US small businesses how they appear in AI answers, what the review includes, and how it differs from the Free AI Wave Check.",
    "AEO Wave Audit | $97 AI Visibility Review | Ocean Tide Drop AI SURFER",
  ],
  contact: ["Contact AI SURFER", "Contact Ocean Tide Drop AI SURFER about AI, search visibility and workflows for your small business."],
  support: ["Support", "Help with AI SURFER purchases, downloads, refunds, and what to do after checkout."],
  privacy: ["Privacy Policy", "How Ocean Tide Drop AI SURFER collects, uses, and protects information for small businesses in Charleston, South Carolina."],
  terms: ["Terms of Service", "Terms for Ocean Tide Drop AI SURFER audits, implementation, and AI services."],
  toolkit: ["AI Wave Check Toolkit", "A one-time $67 AI Wave Check Toolkit with a 20-page PDF and an interactive Notion workspace."],
  "lead-leak-finder": [
    "Lead Leak Review",
    "The $197 Lead Leak Review from Ocean Tide Drop AI SURFER looks at lead capture, response time, and follow-up gaps for small businesses.",
    "Lead Leak Review | $197 Hands-On Follow-Up Review | Ocean Tide Drop AI SURFER",
  ],
};

export const privatePages = {
  "toolkit-access": ["Your AI Wave Check Toolkit", "Download your AI Wave Check Toolkit and open your Notion workspace."],
  "toolkit-download": ["You're in — your AI Wave Check Toolkit", "Download the 20-page AI Wave Check Toolkit PDF and open the Notion toolkit. No giant AI project required."],
};

const offerCatalogs = {
  services: JSON.parse(await readFile(new URL("./schema/services-offer-catalog.json", import.meta.url), "utf8")),
  pricing: JSON.parse(await readFile(new URL("./schema/pricing-offer-catalog.json", import.meta.url), "utf8")),
};

const aboutPageSchema = {
  "@context": "https://schema.org",
  "@type": "AboutPage",
  "@id": "https://aisurfer.surf/about#webpage",
  url: "https://aisurfer.surf/about",
  name: "About Ocean Tide Drop AI SURFER",
  description:
    "Ocean Tide Drop AI SURFER is a Charleston, SC 29414 business founded by Shannon. It helps Charleston, SC and US small businesses with practical AEO and AI visibility.",
  about: { "@id": "https://aisurfer.surf/#organization" },
  mainEntity: { "@id": "https://aisurfer.surf/#organization" },
  mentions: { "@id": "https://aisurfer.surf/#shannon" },
};

const markers = {
  canonical: /(<link rel="canonical" href=")[^"]+(")/,
  shareUrl: /(<meta property="og:url" content=")[^"]+(")/,
  title: /(<title>)[^<]+(<\/title>)/,
  shareTitle: /(<meta property="og:title" content=")[^"]+(")/,
  description: /(<meta name="description" content=")[^"]+(")/,
  shareDescription: /(<meta property="og:description" content=")[^"]+(")/,
  twitterTitle: /(<meta name="twitter:title" content=")[^"]+(")/,
  twitterDescription: /(<meta name="twitter:description" content=")[^"]+(")/,
};

const viewport = '<meta name="viewport" content="width=device-width, initial-scale=1.0" />';

function jsonLdTag(data) {
  const json = JSON.stringify(data, null, 2).split("\n").map((line) => `    ${line}`).join("\n");
  return `\n    <script type="application/ld+json">\n${json}\n    </script>`;
}

function offerCatalogTag(slug) {
  const catalog = offerCatalogs[slug];
  if (!catalog) return "";
  return jsonLdTag(catalog);
}

function aboutPageTag(slug) {
  if (slug !== "about") return "";
  return jsonLdTag(aboutPageSchema);
}

const escapeAttr = (value) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

export function applyPageHead(html, slug, label, description, robots, fullTitle) {
  const url = `${site}/${slug}`;
  const title = escapeAttr(fullTitle ?? `${label} | ${brand}`);
  description = escapeAttr(description);
  for (const [key, value] of Object.entries({
    canonical: url, shareUrl: url, title, shareTitle: title, description, shareDescription: description,
    twitterTitle: title, twitterDescription: description,
  })) {
    const marker = markers[key];
    if (!marker.test(html)) throw new Error(`Cannot generate /${slug}: missing ${key} in built index.html`);
    html = html.replace(marker, (_, start, end) => start + value + end);
  }
  const headTags = [`<meta name="aisurfer-path" content="/${slug}" />`];
  if (robots) headTags.push(`<meta name="robots" content="${robots}" />`);
  if (!html.includes(viewport)) throw new Error(`Cannot generate /${slug}: missing viewport tag`);
  html = html.replace(viewport, `${viewport}\n    ${headTags.join("\n    ")}`);
  const catalogTag = offerCatalogTag(slug);
  if (catalogTag) {
    if (!html.includes("</head>")) throw new Error(`Cannot add OfferCatalog to /${slug}: missing </head>`);
    html = html.replace("</head>", `${catalogTag}\n  </head>`);
  }
  const aboutTag = aboutPageTag(slug);
  if (aboutTag) {
    if (!html.includes("</head>")) throw new Error(`Cannot add AboutPage to /${slug}: missing </head>`);
    html = html.replace("</head>", `${aboutTag}\n  </head>`);
  }
  return html;
}

export function addPathMeta(html, pathname) {
  if (html.includes('name="aisurfer-path"')) return html;
  if (!html.includes(viewport)) throw new Error(`Cannot mark ${pathname}: missing viewport tag`);
  return html.replace(viewport, `${viewport}\n    <meta name="aisurfer-path" content="${pathname}" />`);
}

export function injectRoot(html, body) {
  const marker = '<div id="root"></div>';
  if (!html.includes(marker)) throw new Error("Built HTML is missing an empty #root");
  return html.replace(marker, `<div id="root">${body}</div>`);
}

export function makeSpaShell(html) {
  let shell = html
    .replace(/\s*<link rel="canonical" href="[^"]*"\s*\/?>/, "")
    .replace(/\s*<meta property="og:url" content="[^"]*"\s*\/?>/, "");
  if (!shell.includes('name="robots"')) {
    if (!shell.includes(viewport)) throw new Error("Cannot mark the SPA shell: missing viewport tag");
    shell = shell.replace(viewport, `${viewport}\n    <meta name="robots" content="noindex, nofollow" />`);
  }
  return shell;
}
