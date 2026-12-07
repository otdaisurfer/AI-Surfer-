import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { JSDOM } from "jsdom";

const site = "https://aisurfer.surf";
const articles = ["our-story", "building-ai-surfer-one-wave-at-a-time-episode-1", "building-ai-surfer-one-wave-at-a-time-episode-2"];
const slugs = ["services", "pricing", "products", "wave-check", "about", "contact"];
const paths = ["/", ...slugs.map((slug) => "/" + slug), "/blog/", ...articles.map((slug) => `/blog/${slug}/`)];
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
      assert.match(entry, /^\/assets\//);
      await load(entry.slice(1));
    }
    dom.window.close();
  });
}

test("the Journey feed updates article links without changing any existing item IDs", async () => {
  const dom = new JSDOM(await load("blog/feed.xml"), { contentType: "text/xml" });
  const { document } = dom.window;
  assert.equal(document.querySelector("channel > link").textContent, site + "/blog/");
  const items = [...document.querySelectorAll("item")];
  assert.equal(items.length, articles.length);
  assert.deepEqual(items.map((item) => item.querySelector("link").textContent).sort(),
    articles.map((slug) => `${site}/blog/${slug}/`).sort());
  assert.deepEqual(items.map((item) => item.querySelector('guid[isPermaLink="false"]').textContent).sort(),
    articles.map((slug) => `https://aisurferotd.pages.dev/blog/${slug}/`).sort());
  dom.window.close();
});
