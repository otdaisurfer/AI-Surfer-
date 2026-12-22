import { describe, expect, it } from "vitest";
import { homepageEntityJsonLd } from "./homepageSchema";

describe("homepage entity schema", () => {
  it("links WebSite and WebPage JSON-LD to the organization", () => {
    const [website, webpage] = homepageEntityJsonLd();
    expect(website["@type"]).toBe("WebSite");
    expect(website["@id"]).toBe("https://aisurfer.surf/#website");
    expect(website.publisher).toEqual({ "@id": "https://aisurfer.surf/#organization" });
    expect(webpage["@type"]).toBe("WebPage");
    expect(webpage.isPartOf).toEqual({ "@id": "https://aisurfer.surf/#website" });
    expect(webpage.about).toEqual({ "@id": "https://aisurfer.surf/#organization" });
  });
});
