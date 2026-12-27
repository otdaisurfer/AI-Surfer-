import { describe, expect, it } from "vitest";
import {
  aeoWaveAuditFaqJsonLd,
  aeoWaveAuditFaqs,
  aeoWaveAuditServiceJsonLd,
} from "./aeoWaveAuditFaq";

describe("AEO Wave Audit FAQ and Service schema", () => {
  it("keeps 3 to 5 visible questions", () => {
    expect(aeoWaveAuditFaqs.length).toBeGreaterThanOrEqual(3);
    expect(aeoWaveAuditFaqs.length).toBeLessThanOrEqual(5);
  });

  it("uses the same question and answer text in FAQPage JSON-LD", () => {
    const schema = aeoWaveAuditFaqJsonLd();
    expect(schema["@type"]).toBe("FAQPage");
    expect(schema.mainEntity.map((item) => item.name)).toEqual(aeoWaveAuditFaqs.map((item) => item.question));
    expect(schema.mainEntity.map((item) => item.acceptedAnswer.text)).toEqual(aeoWaveAuditFaqs.map((item) => item.answer));
  });

  it("describes the $97 AEO Wave Audit as a Service for Charleston and the US", () => {
    const service = aeoWaveAuditServiceJsonLd();
    expect(service["@type"]).toBe("Service");
    expect(service.name).toBe("AEO Wave Audit");
    expect(service.url).toBe("https://aisurfer.surf/aeo-wave-audit");
    expect(service.provider["@id"]).toBe("https://aisurfer.surf/#organization");
    expect(service.offers.price).toBe("97");
    expect(service.offers.priceCurrency).toBe("USD");
    expect(JSON.stringify(service.areaServed)).toMatch(/Charleston/);
    expect(JSON.stringify(service.areaServed)).toMatch(/South Carolina/);
    expect(JSON.stringify(service.areaServed)).toMatch(/United States/);
  });
});
