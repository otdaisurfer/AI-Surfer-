import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { episodes } from "../../../public/episodes/catalog.js";
import RouterApp from "../../RouterApp";
import { AuthProvider } from "../../context/AuthContext";

const blogGuides = [
  "/blog/how-to-get-ai-help-for-your-small-business/",
  "/charleston-ai-automation/",
  "/blog/how-to-check-if-chatgpt-mentions-your-business/",
  "/blog/what-is-an-aeo-check/",
  "/blog/charleston-small-business-chatgpt-google-ai-overviews/",
  "/blog/what-does-an-aeo-audit-include-and-cost/",
];

describe("public discovery pages", () => {
  it("gives every commercial episode a crawlable page and a sitemap URL", () => {
    const sitemap = readFileSync("public/sitemap.xml", "utf8");
    for (const episode of episodes) {
      const html = readFileSync(`public/episodes/${episode.slug}/index.html`, "utf8");
      expect(html).toContain("G-PB5GTDQHXT");
      expect(html).toContain('host !== "aisurfer.surf"');
      expect(html).not.toContain("G-GVHNNP6Q6C");
      expect(html).toContain('"@type": "VideoObject"');
      expect(html).toContain(`https://aisurfer.surf/episodes/${episode.slug}/`);
      expect(html).toContain(episode.title[0]);
      expect(sitemap).toContain(`https://aisurfer.surf/episodes/${episode.slug}/`);
    }
  });

  it("loads GA4 on static blog pages and publishes the AEO check guide", () => {
    const article = readFileSync("public/blog/what-is-an-aeo-check/index.html", "utf8");
    const words = article
      .slice(article.indexOf("<article>"), article.indexOf("</article>"))
      .replace(/<[^>]+>/g, " ")
      .match(/[A-Za-z0-9'’$+.-]+/g);
    expect(words?.length).toBeGreaterThanOrEqual(900);
    expect(words?.length).toBeLessThanOrEqual(1300);
    expect(article).toContain("G-PB5GTDQHXT");
    expect(article).toContain('host !== "aisurfer.surf"');
    expect(article).not.toContain("G-GVHNNP6Q6C");
    expect(article).toContain('datetime="2026-12-15"');
    expect(article).toContain('href="/wave-check"');
    expect(article).toContain('"@type": "BlogPosting"');
    expect(readFileSync("public/sitemap.xml", "utf8")).toContain("https://aisurfer.surf/blog/what-is-an-aeo-check/");
    for (const file of [
      "public/blog/index.html",
      "public/blog/our-story/index.html",
      "public/episodes/index.html",
      "public/404.html",
    ]) {
      const html = readFileSync(file, "utf8");
      expect(html).toContain("G-PB5GTDQHXT");
      expect(html).toContain('host !== "aisurfer.surf"');
      expect(html).not.toContain("G-GVHNNP6Q6C");
    }
    const blogIndex = readFileSync("public/blog/index.html", "utf8");
    const blogSchema = JSON.parse(blogIndex.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? "null");
    expect(blogSchema["@type"]).toBe("CollectionPage");
    expect(blogSchema["@id"]).toBe("https://aisurfer.surf/blog/#webpage");
    expect(blogSchema.about).toEqual({ "@id": "https://aisurfer.surf/#organization" });
    expect(blogSchema.mainEntity["@type"]).toBe("Blog");
    expect(blogSchema.mainEntity["@id"]).toBe("https://aisurfer.surf/blog/");
    expect(blogSchema.mainEntity.blogPost).toHaveLength(10);
    expect(blogSchema.mainEntity.blogPost.map((post: { url: string }) => post.url)).toEqual(expect.arrayContaining([
      "https://aisurfer.surf/blog/how-to-get-ai-help-for-your-small-business/",
      "https://aisurfer.surf/blog/how-to-check-if-chatgpt-mentions-your-business/",
      "https://aisurfer.surf/blog/what-is-an-aeo-check/",
      "https://aisurfer.surf/blog/charleston-small-business-chatgpt-google-ai-overviews/",
      "https://aisurfer.surf/blog/what-does-an-aeo-audit-include-and-cost/",
    ]));
    expect(blogIndex).toContain('href="/charleston-ai-automation/"');
    const helpGuide = readFileSync("public/blog/how-to-get-ai-help-for-your-small-business/index.html", "utf8");
    expect(helpGuide).toContain("G-GVHNNP6Q6C");
    expect(helpGuide).toContain('datetime="2027-01-01"');
    expect(helpGuide).toContain('"@type": "BlogPosting"');
    expect(helpGuide).toContain('"@type": "FAQPage"');
    expect(helpGuide).toContain('"@type": "HowTo"');
    expect(readFileSync("public/sitemap.xml", "utf8")).toContain("https://aisurfer.surf/blog/how-to-get-ai-help-for-your-small-business/");
    expect(readFileSync("public/llms.txt", "utf8")).toContain("https://aisurfer.surf/blog/how-to-get-ai-help-for-your-small-business/");
    const charlestonPage = readFileSync("public/charleston-ai-automation/index.html", "utf8");
    expect(charlestonPage).toContain("Charleston, South Carolina");
    expect(charlestonPage).toContain('"@type": "Service"');
    expect(readFileSync("public/sitemap.xml", "utf8")).toContain("https://aisurfer.surf/charleston-ai-automation/");
    expect(readFileSync("public/llms.txt", "utf8")).toContain("https://aisurfer.surf/charleston-ai-automation/");
    const mentionGuide = readFileSync("public/blog/how-to-check-if-chatgpt-mentions-your-business/index.html", "utf8");
    expect(mentionGuide).toContain("G-PB5GTDQHXT");
    expect(mentionGuide).toContain('host !== "aisurfer.surf"');
    expect(mentionGuide).not.toContain("G-GVHNNP6Q6C");
    expect(mentionGuide).toContain('datetime="2026-12-27"');
    expect(mentionGuide).toContain('"@type": "BlogPosting"');
    expect(mentionGuide).toContain('"@type": "FAQPage"');
    expect(readFileSync("public/sitemap.xml", "utf8")).toContain("https://aisurfer.surf/blog/how-to-check-if-chatgpt-mentions-your-business/");
    expect(readFileSync("public/llms.txt", "utf8")).toContain("https://aisurfer.surf/blog/how-to-check-if-chatgpt-mentions-your-business/");
    expect(readFileSync("public/sitemap.xml", "utf8")).toMatch(/<loc>https:\/\/aisurfer\.surf\/blog\/<\/loc>\s*<lastmod>2027-01-01<\/lastmod>/);
    for (const file of ["public/episodes/index.html", "public/404.html"]) {
      const html = readFileSync(file, "utf8");
      expect(html).toContain('href="/blog/"');
      expect(html).toContain('href="/episodes/"');
    }
  });

  it("links the main pages to the guides and episodes", () => {
    for (const route of ["/", "/pricing", "/services", "/about", "/aeo-wave-audit", "/products", "/toolkit", "/contact", "/wave-check"]) {
      const html = renderToStaticMarkup(
        <MemoryRouter initialEntries={[route]}>
          <AuthProvider><RouterApp /></AuthProvider>
        </MemoryRouter>,
      );
      expect(html).toContain('href="/blog/"');
      expect(html).toContain('href="/episodes/"');
      if (route === "/" || route === "/wave-check" || route === "/pricing" || route === "/services" || route === "/about") {
        for (const guide of blogGuides) expect(html).toContain(`href="${guide}"`);
      }
    }
  });
});
