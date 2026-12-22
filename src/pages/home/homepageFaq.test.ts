import { describe, expect, it } from "vitest";
import { homepageFaqJsonLd, homepageFaqs } from "./homepageFaq";

function wordCount(text: string) {
  return text.trim().split(/\s+/).length;
}

describe("homepage FAQ", () => {
  it("answers each high-intent question in 40 to 60 words", () => {
    expect(homepageFaqs).toHaveLength(5);
    for (const item of homepageFaqs) {
      const count = wordCount(item.answer);
      expect(count, item.question).toBeGreaterThanOrEqual(40);
      expect(count, item.question).toBeLessThanOrEqual(60);
    }
  });

  it("links the cost and timeline answers to both AEO guides", () => {
    const cost = homepageFaqs.find((item) => item.question === "How much does an AEO audit cost?");
    const timeline = homepageFaqs.find((item) => item.question === "How long until my business shows up in AI answers?");
    const hrefs = [...(cost?.links ?? []), ...(timeline?.links ?? [])].map((link) => link.href);
    expect(hrefs).toContain("/blog/what-does-an-aeo-audit-include-and-cost/");
    expect(hrefs).toContain("/blog/charleston-small-business-chatgpt-google-ai-overviews/");
  });

  it("uses the same question and answer text in FAQPage JSON-LD", () => {
    const schema = homepageFaqJsonLd();
    expect(schema["@context"]).toBe("https://schema.org");
    expect(schema["@type"]).toBe("FAQPage");
    expect(schema.mainEntity.map((item) => item.name)).toEqual(homepageFaqs.map((item) => item.question));
    expect(schema.mainEntity.map((item) => item.acceptedAnswer.text)).toEqual(homepageFaqs.map((item) => item.answer));
  });
});
