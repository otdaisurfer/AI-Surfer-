import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { JSDOM } from "jsdom";

const site = "https://aisurfer.surf";
const guideArticles = [
  "charleston-small-business-chatgpt-google-ai-overviews",
  "what-does-an-aeo-audit-include-and-cost",
];
const archivedArticles = ["our-story", "building-ai-surfer-one-wave-at-a-time-episode-1", "building-ai-surfer-one-wave-at-a-time-episode-2"];
const christmasArticle = "christmas-edition";
const articles = [...guideArticles, christmasArticle, ...archivedArticles];
const slugs = ["services", "pricing", "products", "wave-check", "about", "contact", "toolkit"];
const paths = ["/", "/episodes/", ...slugs.map((slug) => "/" + slug), "/blog/", ...articles.map((slug) => `/blog/${slug}/`)];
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
    if (!path.startsWith("/blog/")) {
      const entry = document.querySelector('script[type="module"]').getAttribute("src");
      if (path === "/episodes/") assert.equal(entry, "/episodes/series.js");
      else assert.match(entry, /^\/assets\//);
      await load(entry.slice(1));
    }
    dom.window.close();
  });
}

test("the post-purchase toolkit page stays out of search results", async () => {
  const html = await load("toolkit-access.html");
  assert.match(html, /<meta name="robots" content="noindex, nofollow"\s*\/>/);
  const sitemap = new JSDOM(await load("sitemap.xml"), { contentType: "text/xml" });
  const urls = [...sitemap.window.document.querySelectorAll("loc")].map((el) => el.textContent);
  assert.equal(urls.includes(`${site}/toolkit-access`), false);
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
    archivedArticles.map((slug) => `https://aisurferotd.pages.dev/blog/${slug}/`).sort());
  dom.window.close();
});
