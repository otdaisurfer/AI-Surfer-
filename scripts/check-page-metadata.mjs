import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { JSDOM } from "jsdom";
import { episodes } from "../public/episodes/catalog.js";

const site = "https://aisurfer.surf";
const guideArticles = [
  "how-to-get-ai-help-for-your-small-business",
  "how-to-check-if-chatgpt-mentions-your-business",
  "what-is-an-aeo-check",
  "charleston-small-business-chatgpt-google-ai-overviews",
  "what-does-an-aeo-audit-include-and-cost",
];
const organizationSameAs = [
  "https://github.com/otdaisurfer/AI-Surfer-",
  "https://www.youtube.com/@AISurferotd",
  "https://www.tiktok.com/@oceantidedropadmin",
  "https://facebook.com/520398791160627",
  "https://instagram.com/ocean_tide_drop_ai_surfer",
  "https://x.com/AISurferOTD13",
  "https://www.instagram.com/ai_surfer_otd/",
  "https://www.facebook.com/p/Ocean-Tide-Drop-AI-Surfer-61597741337865/",
];
const archivedArticles = ["our-story", "building-ai-surfer-one-wave-at-a-time-episode-1", "building-ai-surfer-one-wave-at-a-time-episode-2"];
const christmasArticle = "christmas-edition";
const episodeThree = "building-ai-surfer-one-wave-at-a-time-episode-3";
const articles = [...guideArticles, christmasArticle, episodeThree, ...archivedArticles];
const slugs = ["services", "pricing", "products", "wave-check", "about", "aeo-wave-audit", "contact", "support", "toolkit"];
const episodePaths = episodes.map((episode) => `/episodes/${episode.slug}/`);
const walkthroughs = JSON.parse(await readFile("src/pages/products/walkthroughs.json", "utf8"));
const paths = ["/", ...walkthroughs.map(item => "/products/" + item.slug), "/episodes/", ...episodePaths, ...slugs.map((slug) => "/" + slug), "/charleston-ai-automation/", "/blog/", ...articles.map((slug) => `/blog/${slug}/`)];
const load = (file) => readFile(`dist/${file}`, "utf8");

test("robots and sitemap advertise only the current public URLs", async () => {
  const robots = await load("robots.txt");
  assert.match(robots, /^Sitemap: https:\/\/aisurfer\.surf\/sitemap\.xml$/m);
  assert.doesNotMatch(robots, /^Disallow:\s*\/\s*$/m);
  const sitemap = new JSDOM(await load("sitemap.xml"), { contentType: "text/xml" });
  const urls = [...sitemap.window.document.querySelectorAll("loc")].map((el) => el.textContent);
  assert.deepEqual(urls.sort(), paths.map((path) => site + path).sort());
  sitemap.window.close();
});

for (const path of paths) {
  test(`initial HTML identifies ${path} as its own preferred URL`, async () => {
    const file = path.endsWith("/") ? path.slice(1) + "index.html" : path.slice(1) + ".html";
    const dom = new JSDOM(await load(file));
    const { document } = dom.window;
    const canonical = [...document.querySelectorAll('link[rel="canonical"]')].map((el) => el.href);
    const shareUrl = [...document.querySelectorAll('meta[property="og:url"]')].map((el) => el.content);
    assert.deepEqual(canonical, [site + path]);
    assert.deepEqual(shareUrl, [site + path]);
    const moduleScript = document.querySelector('script[type="module"]');
    if (path === "/episodes/") {
      const entry = moduleScript.getAttribute("src").split("?")[0];
      assert.equal(entry, "/episodes/series.js");
      await load(entry.slice(1));
    } else if (!path.startsWith("/blog/") && !path.startsWith("/episodes/") && path !== "/charleston-ai-automation/") {
      const entry = moduleScript.getAttribute("src").split("?")[0];
      assert.match(entry, /^\/assets\//);
      await load(entry.slice(1));
    }
    dom.window.close();
  });
}

test("the post-purchase toolkit page stays out of search results", async () => {
  const sitemap = new JSDOM(await load("sitemap.xml"), { contentType: "text/xml" });
  const urls = [...sitemap.window.document.querySelectorAll("loc")].map((el) => el.textContent);
  for (const slug of ["toolkit-access", "toolkit-download"]) {
    const html = await load(`${slug}.html`);
    assert.match(html, /<meta name="robots" content="noindex, nofollow"\s*\/>/);
    assert.equal(urls.includes(`${site}/${slug}`), false);
  }
  sitemap.window.close();
});

test("the build publishes public agent discovery documents", async () => {
  const guide = await load("llms.txt");
  assert.match(guide, /^# Ocean Tide Drop AI SURFER$/m);
  assert.match(guide, /Shannon/);
  assert.match(guide, /small businesses across the United States/);
  assert.match(guide, /Charleston, SC 29414/);
  assert.match(guide, /\(843\) 870-4590/);
  assert.match(guide, /oceantidedropservice@gmail.com/);
  assert.match(guide, /https:\/\/aisurfer\.surf\/about/);
  assert.doesNotMatch(guide, /\$17/);
  const links = [...guide.matchAll(/\]\((https:\/\/[^)]+)\)/g)].map(([, url]) => new URL(url));
  assert.ok(links.length > 0);
  for (const link of links) {
    assert.equal(link.origin, site);
    assert.ok(paths.includes(link.pathname), `Unexpected guide route: ${link.pathname}`);
  }
  assert.ok(links.some((link) => link.pathname === "/wave-check"));

  const manifestPath = "/.well-known/ard.json";
  const manifest = JSON.parse(await load(manifestPath.slice(1)));
  const skill = manifest.entries.find((entry) => entry.type === "application/agent-skills+md");
  assert.ok(skill);
  const skillUrl = new URL(skill.url);
  assert.equal(skillUrl.origin, site);
  assert.match(await load(skillUrl.pathname.slice(1)), /^name: ai-surfer-public-guide$/m);

  const dom = new JSDOM(await load("index.html"));
  assert.equal(dom.window.document.querySelector('link[rel="ard"]')?.getAttribute("href"), manifestPath);
  dom.window.close();
});

test("the Journey feed updates article links without changing any existing item IDs", async () => {
  const dom = new JSDOM(await load("blog/feed.xml"), { contentType: "text/xml" });
  const { document } = dom.window;
  assert.equal(document.querySelector("channel > link").textContent, site + "/blog/");
  const items = [...document.querySelectorAll("item")];
  assert.equal(items.length, articles.length);
  assert.deepEqual(items.map((item) => item.querySelector("link").textContent).sort(),
    articles.map((slug) => `${site}/blog/${slug}/`).sort());
  const guidText = (item, permalink) => item.querySelector(`guid[isPermaLink="${permalink}"]`)?.textContent;
  assert.deepEqual(items.map((item) => guidText(item, "true")).filter(Boolean).sort(),
    [...guideArticles, christmasArticle].map((slug) => `${site}/blog/${slug}/`).sort());
  assert.deepEqual(items.map((item) => guidText(item, "false")).filter(Boolean).sort(),
    [...archivedArticles.map((slug) => `https://aisurferotd.pages.dev/blog/${slug}/`), `${site}/blog/${episodeThree}/`].sort());
  dom.window.close();
});

const visibleCopy = {
  "/": ["Free AI Wave Check", "Stop losing customers", "Charleston", "What is AEO (Answer Engine Optimization)?"],
  "/services": ["AI Services for Small Businesses", "AEO Wave Audit", "$197", "Charleston, SC", "small businesses across the United States"],
  "/pricing": ["Simple AI Help for Small Businesses", "AI Wave Check Toolkit", "$67", "AEO Wave Audit", "$97", "$497", "$1,997", "$3,997", "Charleston, SC", "small businesses across the United States"],
  "/wave-check": ["What type of business do you run?", "Free AI Wave Check", "five questions", "$97 AEO Wave Audit"],
  "/aeo-wave-audit": ["AEO Wave Audit", "$97", "Free AI Wave Check", "Charleston, SC", "100-point"],
  "/products": ["AI Surfer Products", "$97"],
  "/about": ["About AI Surfer", "Charleston", "South Carolina", "Shannon", "29414", "$0", "$97", "$197", "$497", "$1,997", "$3,997", "(843) 870-4590", "oceantidedropservice@gmail.com", "not affiliated with the AISurf surf-forecast app"],
  "/contact": ["Talk to Shannon About Your Business", "Charleston, South Carolina", "AEO Wave Audit", "Free AI Wave Check"],
  "/support": ["Support", "oceantidedropservice@gmail.com", "Refunds"],
  "/toolkit": ["AI Wave Check Toolkit", "$67"],
};

for (const [pathname, phrases] of Object.entries(visibleCopy)) {
  test(`raw HTML for ${pathname} includes readable content and valid JSON-LD`, async () => {
    const file = pathname === "/" ? "index.html" : `${pathname.slice(1)}.html`;
    const html = await load(file);
    const dom = new JSDOM(html);
    const root = dom.window.document.querySelector("#root");
    const text = `${root?.textContent ?? ""} ${html}`;
    for (const phrase of phrases) assert.match(text, new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.ok((root?.textContent ?? "").trim().length > 80, `${pathname} body is empty`);
    const blocks = [...dom.window.document.querySelectorAll('script[type="application/ld+json"]')];
    assert.ok(blocks.length > 0, `${pathname} is missing JSON-LD`);
    for (const block of blocks) {
      const data = JSON.parse(block.textContent);
      assert.equal(data["@context"], "https://schema.org");
    }
    dom.window.close();
  });
}

test("homepage FAQ text matches the FAQPage JSON-LD and the specific description", async () => {
  const html = await load("index.html");
  const dom = new JSDOM(html);
  const { document } = dom.window;
  const visible = [...document.querySelectorAll("#faq article")].map((article) => ({
    question: article.querySelector("h3")?.textContent ?? "",
    answer: article.querySelector("p")?.textContent ?? "",
  }));
  assert.ok(visible.length >= 4 && visible.length <= 5, `expected 4 or 5 FAQs, found ${visible.length}`);
  const blocks = [...document.querySelectorAll('script[type="application/ld+json"]')].map((node) => JSON.parse(node.textContent));
  const faq = blocks.find((data) => data["@type"] === "FAQPage");
  assert.ok(faq, "homepage is missing FAQPage JSON-LD");
  assert.deepEqual(faq.mainEntity.map((item) => ({ question: item.name, answer: item.acceptedAnswer.text })), visible);
  for (const item of visible) {
    const words = item.answer.trim().split(/\s+/).length;
    assert.ok(words >= 40 && words <= 60, `${item.question} has ${words} words`);
  }
  const description = "AI SURFER helps small businesses across the United States improve visibility in AI answers. Based in Charleston, SC. Explore the $97 AEO Wave Audit.";
  assert.equal(document.querySelector('meta[name="description"]')?.getAttribute("content"), description);
  assert.equal(document.querySelector('meta[property="og:description"]')?.getAttribute("content"), description);
  assert.equal(document.querySelector('meta[name="twitter:description"]')?.getAttribute("content"), description);
  const title = "Ocean Tide Drop AI SURFER | AEO for U.S. Small Businesses";
  assert.equal(document.title, title);
  assert.equal(document.querySelector('meta[property="og:title"]')?.content, title);
  assert.equal(document.querySelector('meta[name="twitter:title"]')?.content, title);
  assert.match(visible.find((item) => item.question === "Do you work with businesses outside Charleston?")?.answer ?? "", /across the United States/);
  const organization = blocks.find((data) => Array.isArray(data["@type"]) && data["@type"].includes("ProfessionalService"));
  assert.equal(organization.address.addressLocality, "Charleston");
  assert.equal(organization.address.addressRegion, "SC");
  assert.equal(organization.address.postalCode, "29414");
  assertServiceArea(organization);
  assert.deepEqual(organization.sameAs, organizationSameAs);
  const website = blocks.find((data) => data["@type"] === "WebSite");
  const webpage = blocks.find((data) => data["@type"] === "WebPage");
  assert.equal(website?.["@id"], "https://aisurfer.surf/#website");
  assert.equal(website?.publisher?.["@id"], "https://aisurfer.surf/#organization");
  assert.equal(webpage?.name, title);
  assert.equal(webpage?.description, description);
  assert.equal(webpage?.isPartOf?.["@id"], "https://aisurfer.surf/#website");
  assert.equal(webpage?.about?.["@id"], "https://aisurfer.surf/#organization");
  assert.ok(document.querySelector('#faq a[href="/blog/charleston-small-business-chatgpt-google-ai-overviews/"]'));
  assert.ok(document.querySelector('#faq a[href="/blog/what-does-an-aeo-audit-include-and-cost/"]'));
  dom.window.close();
});

function assertServiceArea(entity) {
  assert.ok(entity.areaServed.some((area) => area["@type"] === "Country" && area.name === "United States"));
  assert.ok(entity.areaServed.some((area) => area["@type"] === "City" && area.name === "Charleston"
    && area.containedInPlace?.name === "South Carolina"));
}

test("national service pages retain Charleston identity, guide links, and service data", async () => {
  const about = new JSDOM(await load("about.html"));
  const aboutBlocks = [...about.window.document.querySelectorAll('script[type="application/ld+json"]')].map((node) => JSON.parse(node.textContent));
  const aboutPage = aboutBlocks.find((data) => data["@type"] === "AboutPage");
  assert.equal(aboutPage?.about?.["@id"], "https://aisurfer.surf/#organization");
  assert.equal(aboutPage?.mentions?.["@id"], "https://aisurfer.surf/#shannon");
  assert.ok(about.window.document.querySelector('a[href="/blog/charleston-small-business-chatgpt-google-ai-overviews/"]'));
  assert.ok(about.window.document.querySelector('a[href="/blog/what-does-an-aeo-audit-include-and-cost/"]'));
  assert.ok(about.window.document.querySelector('a[href="https://github.com/otdaisurfer/AI-Surfer-"]'));
  about.window.close();

  for (const file of ["services.html", "pricing.html"]) {
    const html = await load(file);
    const dom = new JSDOM(html);
    const { document } = dom.window;
    const title = file === "services.html"
      ? "AI Services for U.S. Small Businesses | AI SURFER"
      : "AI Service Pricing for U.S. Small Businesses | AI SURFER";
    const description = document.querySelector('meta[name="description"]')?.content ?? "";
    assert.equal(document.title, title);
    assert.equal(document.querySelector('meta[property="og:title"]')?.content, title);
    assert.equal(document.querySelector('meta[name="twitter:title"]')?.content, title);
    assert.match(description, /small businesses nationwide/);
    assert.match(description, /Charleston, SC/);
    assert.match(description, /\$97 AEO Wave Audit/);
    assert.match(description, file === "services.html" ? /\$197 Lead Leak Review/ : /\$497 Wave Starter/);
    assert.equal(document.querySelector('meta[property="og:description"]')?.content, description);
    assert.equal(document.querySelector('meta[name="twitter:description"]')?.content, description);
    const body = document.querySelector("#root")?.textContent ?? "";
    assert.match(body, /small businesses across the United States from Charleston, SC/);
    assert.doesNotMatch(description + body, /Charleston, (WV|West Virginia)/);
    assert.ok(document.querySelector('a[href="/blog/charleston-small-business-chatgpt-google-ai-overviews/"]'));
    assert.ok(document.querySelector('a[href="/blog/what-does-an-aeo-audit-include-and-cost/"]'));
    assert.ok(document.querySelector('a[href="/aeo-wave-audit"]'));
    const blocks = [...document.querySelectorAll('script[type="application/ld+json"]')].map((node) => JSON.parse(node.textContent));
    const catalog = blocks.find((data) => data["@type"] === "OfferCatalog");
    const audit = catalog.itemListElement.find((item) => item.name === "AEO Wave Audit");
    assert.equal(audit["@type"], "Service");
    assert.equal(audit.provider["@id"], "https://aisurfer.surf/#organization");
    assert.equal(audit.offers.priceCurrency, "USD");
    assert.equal(audit.offers.price, "97");
    assert.equal(audit.url, "https://aisurfer.surf/aeo-wave-audit");
    if (file === "services.html") {
      const leak = catalog.itemListElement.find((item) => item.name === "Lead Leak Review");
      assert.equal(leak["@type"], "Service");
      assertServiceArea(leak);
      assert.equal(leak.provider["@id"], "https://aisurfer.surf/#organization");
      assert.equal(leak.offers.price, "197");
      assert.equal(leak.offers.priceCurrency, "USD");
    }
    assertServiceArea(audit);
    dom.window.close();
  }
});

test("every sitemap URL has a lastmod date", async () => {
  const sitemap = new JSDOM(await load("sitemap.xml"), { contentType: "text/xml" });
  const urls = [...sitemap.window.document.querySelectorAll("url")];
  assert.equal(urls.length, paths.length);
  for (const url of urls) {
    assert.match(url.querySelector("lastmod")?.textContent ?? "", /^\d{4}-\d{2}-\d{2}$/);
  }
  sitemap.window.close();
});

test("the dedicated AEO Wave Audit page answers first and exposes matching FAQ and Service JSON-LD", async () => {
  const html = await load("aeo-wave-audit.html");
  const dom = new JSDOM(html);
  const { document } = dom.window;
  assert.match(document.querySelector("title")?.textContent ?? "", /AEO Wave Audit/);
  assert.doesNotMatch(document.querySelector("title")?.textContent ?? "", /AEO \+ GEO/);
  assert.ok(document.querySelector('a[href="/audit/checkout"]'));
  assert.ok(document.querySelector('a[href="/wave-check"]'));
  const visible = [...document.querySelectorAll("#faq article")].map((article) => ({
    question: article.querySelector("h3")?.textContent ?? "",
    answer: article.querySelector("p")?.textContent ?? "",
  }));
  assert.ok(visible.length >= 3 && visible.length <= 5, `expected 3 to 5 FAQs, found ${visible.length}`);
  const blocks = [...document.querySelectorAll('script[type="application/ld+json"]')].map((node) => JSON.parse(node.textContent));
  const faq = blocks.find((data) => data["@type"] === "FAQPage");
  const service = blocks.find((data) => data["@type"] === "Service" && data.name === "AEO Wave Audit");
  assert.ok(faq, "AEO Wave Audit page is missing FAQPage JSON-LD");
  assert.ok(service, "AEO Wave Audit page is missing Service JSON-LD");
  assert.deepEqual(faq.mainEntity.map((item) => ({ question: item.name, answer: item.acceptedAnswer.text })), visible);
  assert.equal(service.url, "https://aisurfer.surf/aeo-wave-audit");
  assert.equal(service.provider["@id"], "https://aisurfer.surf/#organization");
  assert.equal(service.offers.price, "97");
  assert.equal(service.offers.priceCurrency, "USD");
  const areaNames = JSON.stringify(service.areaServed);
  assert.match(areaNames, /Charleston/);
  assert.match(areaNames, /South Carolina/);
  assert.match(areaNames, /United States/);
  dom.window.close();
});

test("contact FAQ text matches FAQPage JSON-LD", async () => {
  const html = await load("contact.html");
  const dom = new JSDOM(html);
  const { document } = dom.window;
  const visible = [...document.querySelectorAll("#faq article")].map((article) => ({
    question: article.querySelector("h3")?.textContent ?? "",
    answer: article.querySelector("p")?.textContent ?? "",
  }));
  assert.ok(visible.length >= 3 && visible.length <= 5, `expected 3 to 5 FAQs, found ${visible.length}`);
  const blocks = [...document.querySelectorAll('script[type="application/ld+json"]')].map((node) => JSON.parse(node.textContent));
  const faq = blocks.find((data) => data["@type"] === "FAQPage");
  assert.ok(faq, "contact page is missing FAQPage JSON-LD");
  assert.deepEqual(faq.mainEntity.map((item) => ({ question: item.name, answer: item.acceptedAnswer.text })), visible);
  assert.doesNotMatch(html, /AI Pre-Consultancy Initialization_/);
  assert.doesNotMatch(html, /after I initialize a strategy/);
  dom.window.close();
});

test("wave-check title does not call the free check an audit", async () => {
  const html = await load("wave-check.html");
  const dom = new JSDOM(html);
  const title = dom.window.document.querySelector("title")?.textContent ?? "";
  assert.match(title, /Free AI Wave Check/);
  assert.doesNotMatch(title, /audit/i);
  assert.match(html, /href="\/aeo-wave-audit"/);
  dom.window.close();
});

test("high-intent episode pages include answer-first summaries and keep VideoObject JSON-LD", async () => {
  for (const slug of ["ai-visibility", "wave-check", "lead-leaks", "offer-ladder", "busy-shop"]) {
    const html = await load(`episodes/${slug}/index.html`);
    const summary = html.split("What this means for small businesses")[1]?.split("<h2>")[0] ?? "";
    const words = summary.replace(/<[^>]+>/g, " ").trim().split(/\s+/).filter(Boolean);
    assert.match(html, /What this means for small businesses/);
    assert.ok(words.length >= 150 && words.length <= 250, `${slug} summary has ${words.length} words`);
    assert.match(html, /href="\/aeo-wave-audit"/);
    assert.match(html, /"@type": "VideoObject"/);
    assert.match(summary, /Charleston/);
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
    assert.ok(blocks.length > 0, `${slug} is missing JSON-LD`);
    for (const block of blocks) JSON.parse(block[1]);
  }
});

test("the AEO audit-cost guide links to the dedicated audit page", async () => {
  const html = await load("blog/what-does-an-aeo-audit-include-and-cost/index.html");
  assert.match(html, /href="https:\/\/aisurfer\.surf\/aeo-wave-audit"/);
});

test("retired $17 membership pricing is absent from public pages and structured data", async () => {
  for (const file of ["about.html", "pricing.html", "services.html", "llms.txt", "episodes/offer-ladder/index.html"]) {
    const html = await load(file);
    assert.doesNotMatch(html, /\$17(?:\/mo|\/month| a month|\/mo membership)?/);
    assert.doesNotMatch(html, /"price": "17"/);
    assert.doesNotMatch(html, /Membership — \$17/);
  }
});

test("prerendered pages keep one verified organization sameAs list", async () => {
  for (const file of ["index.html", "about.html", "services.html", "pricing.html", "wave-check.html", "aeo-wave-audit.html", "contact.html"]) {
    const html = await load(file);
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]));
    const organization = blocks.find((data) => Array.isArray(data["@type"]) && data["@type"].includes("ProfessionalService"));
    assert.ok(organization, `${file} is missing organization JSON-LD`);
    assert.equal(organization["@id"], "https://aisurfer.surf/#organization");
    assert.deepEqual(organization.sameAs, organizationSameAs);
  }
});

test("the mention-check guide publishes matching BlogPosting and FAQ JSON-LD", async () => {
  const html = await load("blog/how-to-check-if-chatgpt-mentions-your-business/index.html");
  const sitemap = await load("sitemap.xml");
  const llms = await load("llms.txt");
  assert.match(sitemap, /<loc>https:\/\/aisurfer\.surf\/blog\/how-to-check-if-chatgpt-mentions-your-business\/<\/loc>\s*<lastmod>2026-12-27<\/lastmod>/);
  assert.match(llms, /https:\/\/aisurfer\.surf\/blog\/how-to-check-if-chatgpt-mentions-your-business\//);
  const dom = new JSDOM(html);
  const { document } = dom.window;
  assert.equal(document.title, "Check If ChatGPT Mentions Your Business | AI SURFER");
  assert.equal(document.querySelector("h1")?.textContent, "How do I check if ChatGPT, Gemini, Perplexity, or Google AI Overviews mention my small business?");
  assert.equal(document.querySelector("time")?.getAttribute("datetime"), "2026-12-27");
  const faqHeading = [...document.querySelectorAll("h2")].find((heading) => heading.textContent === "Frequently asked questions");
  assert.ok(faqHeading, "mention-check guide is missing the FAQ heading");
  const visible = [];
  for (let node = faqHeading.nextElementSibling; node; node = node.nextElementSibling) {
    if (node.tagName === "H2") break;
    if (node.tagName === "H3") {
      visible.push({ question: node.textContent ?? "", answer: node.nextElementSibling?.textContent ?? "" });
    }
  }
  const blocks = [...document.querySelectorAll('script[type="application/ld+json"]')].map((node) => JSON.parse(node.textContent));
  const posting = blocks.find((data) => data["@type"] === "BlogPosting");
  const faq = blocks.find((data) => data["@type"] === "FAQPage");
  assert.equal(posting?.["@id"], "https://aisurfer.surf/blog/how-to-check-if-chatgpt-mentions-your-business/#blogposting");
  assert.equal(posting?.datePublished, "2026-12-27");
  assert.equal(posting?.dateModified, "2026-12-27");
  assert.equal(posting?.publisher?.["@id"], "https://aisurfer.surf/#organization");
  assert.equal(faq?.["@id"], "https://aisurfer.surf/blog/how-to-check-if-chatgpt-mentions-your-business/#faq");
  assert.deepEqual(faq.mainEntity.map((item) => ({ question: item.name, answer: item.acceptedAnswer.text })), visible);
  assert.doesNotMatch(html, /AEO \+ GEO/);
  dom.window.close();
});

function visibleFaqs(document) {
  const faqHeading = [...document.querySelectorAll("h2")].find((heading) => heading.textContent === "Frequently asked questions");
  const visible = [];
  for (let node = faqHeading?.nextElementSibling; node; node = node.nextElementSibling) {
    if (node.tagName === "H2") break;
    if (node.tagName === "H3") {
      visible.push({ question: node.textContent ?? "", answer: node.nextElementSibling?.textContent ?? "" });
    }
  }
  return visible;
}

test("the AI help guide publishes matching BlogPosting, HowTo, FAQ, and breadcrumb JSON-LD", async () => {
  const html = await load("blog/how-to-get-ai-help-for-your-small-business/index.html");
  const sitemap = await load("sitemap.xml");
  const llms = await load("llms.txt");
  assert.match(sitemap, /<loc>https:\/\/aisurfer\.surf\/blog\/how-to-get-ai-help-for-your-small-business\/<\/loc>\s*<lastmod>2027-01-01<\/lastmod>/);
  assert.match(llms, /https:\/\/aisurfer\.surf\/blog\/how-to-get-ai-help-for-your-small-business\//);
  const dom = new JSDOM(html);
  const { document } = dom.window;
  assert.equal(document.title, "How to Get AI Help for Your Small Business | AI SURFER");
  assert.equal(document.querySelector("h1")?.textContent, "How do I get AI help or AI automation for my small business?");
  const answer = document.querySelector("p.lead.answer")?.textContent?.replace(/^Short answer:\s*/, "") ?? "";
  const words = answer.trim().split(/\s+/);
  assert.ok(words.length >= 40 && words.length <= 60, `AI help short answer has ${words.length} words`);
  const visible = visibleFaqs(document);
  assert.equal(visible.length, 6);
  const blocks = [...document.querySelectorAll('script[type="application/ld+json"]')].map((node) => JSON.parse(node.textContent));
  const posting = blocks.find((data) => data["@type"] === "BlogPosting");
  const faq = blocks.find((data) => data["@type"] === "FAQPage");
  const howto = blocks.find((data) => data["@type"] === "HowTo");
  const crumbs = blocks.find((data) => data["@type"] === "BreadcrumbList");
  assert.equal(posting?.["@id"], "https://aisurfer.surf/blog/how-to-get-ai-help-for-your-small-business/#blogposting");
  assert.equal(posting?.datePublished, "2027-01-01");
  assert.equal(faq?.["@id"], "https://aisurfer.surf/blog/how-to-get-ai-help-for-your-small-business/#faq");
  assert.deepEqual(faq.mainEntity.map((item) => ({ question: item.name, answer: item.acceptedAnswer.text })), visible);
  assert.equal(howto?.step?.length, 5);
  assert.equal(crumbs?.itemListElement?.at(-1)?.item, "https://aisurfer.surf/blog/how-to-get-ai-help-for-your-small-business/");
  assert.match(html, /href="\/charleston-ai-automation\/"/);
  assert.match(html, /href="\/wave-check"/);
  assert.match(html, /href="\/products\/ai-lead-leak-finder"/);
  assert.match(html, /https:\/\/aisurfer\.surf\/#lead-leak-finder/);
  assert.doesNotMatch(html, /href="\/lead-leak-finder"/);
  assert.doesNotMatch(html, /AEO \+ GEO/);
  assert.doesNotMatch(html, /otdaisurfer\.surf/);
  dom.window.close();
});

test("the Charleston AI automation page answers first and exposes Service, FAQ, and breadcrumb JSON-LD", async () => {
  const html = await load("charleston-ai-automation/index.html");
  const sitemap = await load("sitemap.xml");
  const llms = await load("llms.txt");
  assert.match(sitemap, /<loc>https:\/\/aisurfer\.surf\/charleston-ai-automation\/<\/loc>\s*<lastmod>2027-01-01<\/lastmod>/);
  assert.match(llms, /https:\/\/aisurfer\.surf\/charleston-ai-automation\//);
  const dom = new JSDOM(html);
  const { document } = dom.window;
  assert.match(document.title, /Charleston, SC/);
  assert.match(document.body.textContent ?? "", /Charleston, South Carolina/);
  assert.doesNotMatch(document.body.textContent ?? "", /Charleston, WV/);
  const answer = document.querySelector("p.lead.answer")?.textContent?.replace(/^Short answer:\s*/, "") ?? "";
  const words = answer.trim().split(/\s+/);
  assert.ok(words.length >= 40 && words.length <= 60, `Charleston short answer has ${words.length} words`);
  assert.match(answer, /Ocean Tide Drop AI SURFER/);
  const visible = visibleFaqs(document);
  assert.ok(visible.length >= 5 && visible.length <= 6, `expected 5 or 6 FAQs, found ${visible.length}`);
  const blocks = [...document.querySelectorAll('script[type="application/ld+json"]')].map((node) => JSON.parse(node.textContent));
  const webpage = blocks.find((data) => data["@type"] === "WebPage");
  const service = blocks.find((data) => data["@type"] === "Service");
  const faq = blocks.find((data) => data["@type"] === "FAQPage");
  const crumbs = blocks.find((data) => data["@type"] === "BreadcrumbList");
  assert.equal(webpage?.["@id"], "https://aisurfer.surf/charleston-ai-automation/#webpage");
  assert.equal(service?.provider?.["@id"], "https://aisurfer.surf/#organization");
  assert.equal(service?.address?.addressLocality, "Charleston");
  assert.equal(service?.address?.addressRegion, "SC");
  assert.equal(service?.address?.postalCode, "29414");
  assert.ok(service?.areaServed?.some((area) => area["@type"] === "City" && area.name === "Charleston"));
  assert.ok(service?.areaServed?.some((area) => area.name === "Lowcountry"));
  assert.deepEqual(faq.mainEntity.map((item) => ({ question: item.name, answer: item.acceptedAnswer.text })), visible);
  assert.equal(crumbs?.itemListElement?.at(-1)?.item, "https://aisurfer.surf/charleston-ai-automation/");
  assert.match(html, /AEO Wave Audit/);
  assert.match(html, /href="\/blog\/how-to-get-ai-help-for-your-small-business\/"/);
  assert.ok(document.querySelector('a.button[href="/wave-check"]'));
  assert.ok(document.querySelector('a[href="/products/ai-lead-leak-finder"]'));
  assert.match(html, /\$197 Lead Leak Review/);
  assert.match(html, /https:\/\/aisurfer\.surf\/#lead-leak-finder/);
  assert.doesNotMatch(html, /href="\/lead-leak-finder"/);
  assert.doesNotMatch(html, /AEO \+ GEO/);
  assert.doesNotMatch(html, /otdaisurfer\.surf/);
  for (const name of ["Pulse Change Management", "Charleston AI", "Holy City AI", "Palmetto AI Automation", "Salty Dog Solutions", "ADVYON"]) {
    assert.doesNotMatch(html, new RegExp(name));
  }
  dom.window.close();
});

test("the $97 audit keeps one name on public pages and in llms.txt", async () => {
  for (const file of ["index.html", "pricing.html", "about.html", "services.html", "aeo-wave-audit.html", "llms.txt", "blog/what-does-an-aeo-audit-include-and-cost/index.html", "blog/how-to-check-if-chatgpt-mentions-your-business/index.html"]) {
    const html = await load(file);
    assert.match(html, /AEO Wave Audit/);
    assert.doesNotMatch(html, /AEO \+ GEO/);
  }
});

test("blog index prerenders CollectionPage and Blog JSON-LD for published posts", async () => {
  const html = await load("blog/index.html");
  const sitemap = await load("sitemap.xml");
  assert.match(sitemap, /<loc>https:\/\/aisurfer\.surf\/blog\/<\/loc>\s*<lastmod>2027-01-01<\/lastmod>/);
  const dom = new JSDOM(html);
  const blocks = [...dom.window.document.querySelectorAll('script[type="application/ld+json"]')].map((node) => JSON.parse(node.textContent));
  assert.equal(blocks.length, 1, "blog index should publish one JSON-LD graph");
  const page = blocks[0];
  assert.equal(page["@context"], "https://schema.org");
  assert.equal(page["@type"], "CollectionPage");
  assert.equal(page["@id"], "https://aisurfer.surf/blog/#webpage");
  assert.equal(page.url, "https://aisurfer.surf/blog/");
  assert.equal(page.about?.["@id"], "https://aisurfer.surf/#organization");
  assert.equal(page.publisher?.["@id"], "https://aisurfer.surf/#organization");
  assert.equal(page.isPartOf?.["@id"], "https://aisurfer.surf/#website");
  const blog = page.mainEntity;
  assert.equal(blog["@type"], "Blog");
  assert.equal(blog["@id"], "https://aisurfer.surf/blog/");
  assert.equal(blog.publisher?.["@id"], "https://aisurfer.surf/#organization");
  const ids = [page["@id"], blog["@id"], ...blog.blogPost.map((post) => post["@id"])];
  assert.equal(new Set(ids).size, ids.length, "blog JSON-LD @id values must be unique");
  assert.deepEqual(blog.blogPost.map((post) => post.url).sort(), articles.map((slug) => `${site}/blog/${slug}/`).sort());
  for (const post of blog.blogPost) {
    assert.equal(post["@type"], "BlogPosting");
    assert.match(post.headline, /\S/);
    assert.ok(html.includes(`href="/blog/${new URL(post.url).pathname.split("/").filter(Boolean).at(-1)}/"`));
  }
  assert.doesNotMatch(html, /AEO \+ GEO/);
  dom.window.close();
});

for (const [file, heading] of [["privacy.html", "Privacy Policy"], ["terms.html", "Terms of Service"]]) {
  test(`raw HTML for /${file.replace(".html", "")} includes ${heading}`, async () => {
    const html = await load(file);
    const dom = new JSDOM(html);
    assert.match(dom.window.document.querySelector("#root")?.textContent ?? "", new RegExp(heading));
    for (const block of dom.window.document.querySelectorAll('script[type="application/ld+json"]')) {
      JSON.parse(block.textContent);
    }
    dom.window.close();
  });
}

test("pricing initial HTML includes the public audit offer and unchanged Stripe destination", async () => {
  const dom = new JSDOM(await load("pricing.html"));
  const root = dom.window.document.querySelector("#root");
  assert.match(root.textContent, /\$67/);
  assert.match(root.textContent, /\$97/);
  assert.match(root.textContent, /The \$67 AI Wave Check Toolkit is the self-guided next step/);
  assert.match(root.textContent, /The \$97 AEO Wave Audit is a separate done-for-you review/);
  assert.match(root.textContent, /small businesses across the United States from Charleston, SC/);
  assert.ok(root.querySelector('a[href="/toolkit/checkout"]'));
  assert.ok(root.querySelector('a[href="/audit/checkout"]'));
  assert.ok(root.querySelector('a[href="/wave-starter/checkout"]'));
  assert.equal(root.textContent.includes("Complete Edition"), false);
  assert.equal(root.querySelector('a[href="https://buy.stripe.com/cNi00j5BFcFAcDg7RR4gg03"]'), null);
  dom.window.close();
});
