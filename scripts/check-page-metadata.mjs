import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { JSDOM } from "jsdom";
import { episodes } from "../public/episodes/catalog.js";

const site = "https://aisurfer.surf";
const guideArticles = [
  "what-is-an-aeo-check",
  "charleston-small-business-chatgpt-google-ai-overviews",
  "what-does-an-aeo-audit-include-and-cost",
];
const archivedArticles = ["our-story", "building-ai-surfer-one-wave-at-a-time-episode-1", "building-ai-surfer-one-wave-at-a-time-episode-2"];
const christmasArticle = "christmas-edition";
const episodeThree = "building-ai-surfer-one-wave-at-a-time-episode-3";
const articles = [...guideArticles, christmasArticle, episodeThree, ...archivedArticles];
const slugs = ["services", "pricing", "products", "wave-check", "about", "contact", "support", "toolkit"];
const episodePaths = episodes.map((episode) => `/episodes/${episode.slug}/`);
const walkthroughs = JSON.parse(await readFile("src/pages/products/walkthroughs.json", "utf8"));
const paths = ["/", ...walkthroughs.map(item => "/products/" + item.slug), "/episodes/", ...episodePaths, ...slugs.map((slug) => "/" + slug), "/blog/", ...articles.map((slug) => `/blog/${slug}/`)];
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
    } else if (!path.startsWith("/blog/") && !path.startsWith("/episodes/")) {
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
  "/services": ["AI Services for Small Businesses", "AI Surfer Wave Audit", "$197"],
  "/pricing": ["Simple AI Help for Small Businesses", "AI Surfer Wave Audit", "$97", "$497", "$1,997", "$3,997"],
  "/wave-check": ["What type of business do you run?", "Free AI Wave Check"],
  "/products": ["AI Surfer Products", "$97"],
  "/about": ["About AI Surfer", "Charleston", "South Carolina", "not affiliated with the AISurf surf-forecast app"],
  "/contact": ["Talk to Shannon About Your Business", "Charleston, South Carolina"],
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
  const description = "Ocean Tide Drop AI SURFER helps Charleston, SC small businesses get found in ChatGPT and Google AI Overviews, starting with a $97 AI Surfer Wave Audit.";
  assert.equal(document.querySelector('meta[name="description"]')?.getAttribute("content"), description);
  assert.equal(document.querySelector('meta[property="og:description"]')?.getAttribute("content"), description);
  assert.equal(document.querySelector('meta[name="twitter:description"]')?.getAttribute("content"), description);
  assert.match(document.querySelector("title")?.textContent ?? "", /Charleston/);
  const organization = blocks.find((data) => Array.isArray(data["@type"]) && data["@type"].includes("ProfessionalService"));
  assert.deepEqual(organization.sameAs, ["https://github.com/otdaisurfer/AI-Surfer-"]);
  dom.window.close();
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

test("the $97 audit keeps one name on public pages and in llms.txt", async () => {
  for (const file of ["index.html", "pricing.html", "about.html", "services.html", "llms.txt", "blog/what-does-an-aeo-audit-include-and-cost/index.html"]) {
    const html = await load(file);
    assert.match(html, /AI Surfer Wave Audit/);
    assert.doesNotMatch(html, /AEO \+ GEO/);
  }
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
  assert.match(root.textContent, /\$97/);
  assert.match(root.textContent, /Start with the \$97 AI Surfer Wave Audit/);
  assert.ok(root.querySelector('a[href="https://buy.stripe.com/eVq4gzaVZ350cDg5JJ4gg0a"]'));
  assert.ok(root.querySelector('a[href="https://buy.stripe.com/aFa8wP7JN3500Uy1tt4gg0b"]'));
  assert.equal(root.querySelector('a[href="https://buy.stripe.com/cNi00j5BFcFAcDg7RR4gg03"]'), null);
  dom.window.close();
});
