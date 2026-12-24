import { readFile } from "node:fs/promises";

const site = "https://aisurfer.surf";
const brand = "Ocean Tide Drop AI SURFER";

export const publicPages = {
  services: ["AI Services", "Explore AI SURFER services for small businesses, from search visibility audits to AI workflow setup."],
  pricing: ["AI SURFER Pricing", "Compare the Free AI Wave Check, AI Surfer Wave Audit, Wave Starter and other AI SURFER offers."],
  products: ["AI SURFER Products", "Explore AI SURFER tools and resources for small businesses."],
  "wave-check": [
    "Free AI Wave Check",
    "Free 5-question AI Wave Check for small businesses. Get your AI opportunity score, your biggest visibility or follow-up gap, and a clear first step in about 2 minutes.",
    "Free AI Wave Check: 5-Question AEO & AI Visibility Checker | AI SURFER",
  ],
  about: ["About AI SURFER", "Meet Ocean Tide Drop AI SURFER and learn how we help small businesses put AI to work."],
  contact: ["Contact AI SURFER", "Contact Ocean Tide Drop AI SURFER about AI, search visibility and workflows for your small business."],
  support: ["Support", "Help with AI SURFER purchases, downloads, refunds, and what to do after checkout."],
  privacy: ["Privacy Policy", "How Ocean Tide Drop AI SURFER collects, uses, and protects information for small businesses in Charleston, South Carolina."],
  terms: ["Terms of Service", "Terms for Ocean Tide Drop AI SURFER audits, implementation, and AI services."],
  toolkit: ["AI Wave Check Toolkit", "A 28-page AI Wave Check Toolkit and AI Visibility Report, plus an interactive Notion workspace."],
};

export const privatePages = {
  "toolkit-access": ["Secure AI Wave Check Toolkit access", "Verify your purchase to access the 28-page Toolkit and request private workspace access."],
  "toolkit-download": ["Secure AI Wave Check Toolkit access", "Verify your purchase to access the 28-page Toolkit and request private workspace access."],
};

const offerCatalogs = {
  services: JSON.parse(await readFile(new URL("./schema/services-offer-catalog.json", import.meta.url), "utf8")),
  pricing: JSON.parse(await readFile(new URL("./schema/pricing-offer-catalog.json", import.meta.url), "utf8")),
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

function offerCatalogTag(slug) {
  const catalog = offerCatalogs[slug];
  if (!catalog) return "";
  const json = JSON.stringify(catalog, null, 2).split("\n").map((line) => `    ${line}`).join("\n");
  return `\n    <script type="application/ld+json">\n${json}\n    </script>`;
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
