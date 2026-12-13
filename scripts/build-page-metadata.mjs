import { readFile, writeFile } from "node:fs/promises";

const site = "https://aisurfer.surf";
const brand = "Ocean Tide Drop AI SURFER";
// Pages serves <slug>.html at /<slug>. Unlisted SPA routes retain its native fallback.
const pages = {
  services: ["AI Services", "Explore AI SURFER services for small businesses, from search visibility audits to AI workflow setup."],
  pricing: ["AI SURFER Pricing", "Compare the Free AI Wave Check, AEO Wave Audit, Wave Starter and other AI SURFER offers."],
  products: ["AI SURFER Products", "Explore AI SURFER tools and resources for small businesses."],
  "wave-check": ["Free AI Wave Check", "Answer five questions to find where your small business could use AI or recover missed opportunities."],
  about: ["About AI SURFER", "Meet Ocean Tide Drop AI SURFER and learn how we help small businesses put AI to work."],
  contact: ["Contact AI SURFER", "Contact Ocean Tide Drop AI SURFER about AI, search visibility and workflows for your small business."],
  toolkit: ["AI Wave Check Toolkit", "A 28-page AI Wave Check Toolkit and AI Visibility Report, plus an interactive Notion workspace."],
};

const privatePages = {
  "toolkit-access": ["Your AI Wave Check Toolkit", "Download your AI Wave Check Toolkit and open your Notion workspace."],
};

const offerCatalogs = {
  services: JSON.parse(await readFile(new URL("./schema/services-offer-catalog.json", import.meta.url), "utf8")),
  pricing: JSON.parse(await readFile(new URL("./schema/pricing-offer-catalog.json", import.meta.url), "utf8")),
};

function offerCatalogTag(slug) {
  const catalog = offerCatalogs[slug];
  if (!catalog) return "";
  const json = JSON.stringify(catalog, null, 2).split("\n").map((line) => `    ${line}`).join("\n");
  return `\n    <script type="application/ld+json">\n${json}\n    </script>`;
}

const index = await readFile("dist/index.html", "utf8");
const markers = {
  canonical: /(<link rel="canonical" href=")[^"]+(")/,
  shareUrl: /(<meta property="og:url" content=")[^"]+(")/,
  title: /(<title>)[^<]+(<\/title>)/,
  shareTitle: /(<meta property="og:title" content=")[^"]+(")/,
  description: /(<meta name="description" content=")[^"]+(")/,
  shareDescription: /(<meta property="og:description" content=")[^"]+(")/,
};

const viewport = '<meta name="viewport" content="width=device-width, initial-scale=1.0" />';

async function writePage(slug, label, description, robots) {
  const url = `${site}/${slug}`;
  const title = `${label} | ${brand}`;
  let html = index;
  for (const [key, value] of Object.entries({
    canonical: url, shareUrl: url, title, shareTitle: title, description, shareDescription: description,
  })) {
    const marker = markers[key];
    if (!marker.test(html)) throw new Error(`Cannot generate /${slug}: missing ${key} in built index.html`);
    html = html.replace(marker, (_, start, end) => start + value + end);
  }
  if (robots) {
    if (!html.includes(viewport)) throw new Error(`Cannot generate /${slug}: missing viewport tag`);
    html = html.replace(viewport, `${viewport}\n    <meta name="robots" content="${robots}" />`);
  }
  const catalogTag = offerCatalogTag(slug);
  if (catalogTag) {
    if (!html.includes("</head>")) throw new Error(`Cannot add OfferCatalog to /${slug}: missing </head>`);
    html = html.replace("</head>", `${catalogTag}\n  </head>`);
  }
  await writeFile(`dist/${slug}.html`, html);
}

for (const [slug, [label, description]] of Object.entries(pages)) {
  await writePage(slug, label, description);
}

for (const [slug, [label, description]] of Object.entries(privatePages)) {
  await writePage(slug, label, description, "noindex, nofollow");
}
