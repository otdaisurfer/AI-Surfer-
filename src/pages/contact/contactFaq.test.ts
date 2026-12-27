import { describe, expect, it } from "vitest";
import { contactFaqJsonLd, contactFaqs } from "./contactFaq";

describe("contact FAQ", () => {
  it("keeps 3 to 5 AEO, pricing, and contact questions", () => {
    expect(contactFaqs.length).toBeGreaterThanOrEqual(3);
    expect(contactFaqs.length).toBeLessThanOrEqual(5);
    expect(contactFaqs.map((item) => item.question).join(" ")).toMatch(/AEO Wave Audit/);
    expect(contactFaqs.map((item) => item.question).join(" ")).toMatch(/Free AI Wave Check/);
  });

  it("uses the same question and answer text in FAQPage JSON-LD", () => {
    const schema = contactFaqJsonLd();
    expect(schema["@type"]).toBe("FAQPage");
    expect(schema.mainEntity.map((item) => item.name)).toEqual(contactFaqs.map((item) => item.question));
    expect(schema.mainEntity.map((item) => item.acceptedAnswer.text)).toEqual(contactFaqs.map((item) => item.answer));
  });
});
