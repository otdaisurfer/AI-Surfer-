import { describe, expect, it } from "vitest";
import { buildAuthRedirectUrl, safeAuthReturnPath } from "./authReturn";

describe("AEO checkout auth return", () => {
  it("keeps the paid AEO checkout as a safe post-auth destination", () => {
    expect(safeAuthReturnPath("/audit/checkout", "https://aisurfer.surf")).toBe("/audit/checkout");
  });

  it("preserves the paid audit intake session after authentication", () => {
    expect(
      safeAuthReturnPath(
        "/audit/intake?session_id=cs_live_example",
        "https://aisurfer.surf",
      ),
    ).toBe("/audit/intake?session_id=cs_live_example");
  });

  it("preserves a paid audit report route after authentication", () => {
    expect(
      safeAuthReturnPath(
        "/audit/report/order-123",
        "https://aisurfer.surf",
      ),
    ).toBe("/audit/report/order-123");
  });

  it("rejects an external return destination", () => {
    expect(
      safeAuthReturnPath("https://example.com/steal", "https://aisurfer.surf"),
    ).toBe("/members");
  });

  it("encodes the checkout destination into the signup confirmation redirect", () => {
    expect(
      buildAuthRedirectUrl(
        "https://aisurfer.surf",
        "/audit/checkout",
      ),
    ).toBe(
      "https://aisurfer.surf/login?returnTo=%2Faudit%2Fcheckout",
    );
  });
});

// Toolkit recovery is a clean, same-origin return; no receipt data crosses login.
describe("Toolkit auth return", () => {
  it("preserves both clean Toolkit destinations", () => {
    for (const path of ["/toolkit-download", "/toolkit-access"]) {
      expect(safeAuthReturnPath(path + "?session_id=synthetic#receipt", "https://aisurfer.surf")).toBe(path);
    }
  });
  it("does not permit an external Toolkit lookalike", () => {
    expect(safeAuthReturnPath("https://example.invalid/toolkit-access", "https://aisurfer.surf")).toBe("/members");
  });
});
