import { describe, expect, it, vi } from "vitest";
import { handleToolkitPdf } from "./toolkit-pdf";
import { TOOLKIT_PDF_ASSET_PATH, TOOLKIT_PDF_FILE_NAME, TOOLKIT_PDF_TOKEN } from "../../src/pages/toolkit/toolkitPdfAccess";

const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46]);

function envWithPdf() {
  return {
    ASSETS: {
      fetch: vi.fn(async (input: Request | string) => {
        const url = new URL(typeof input === "string" ? input : input.url);
        expect(url.pathname).toBe(TOOLKIT_PDF_ASSET_PATH);
        expect(url.search).toBe("");
        return new Response(pdf, {
          status: 200,
          headers: { "Content-Type": "application/pdf", "Content-Length": String(pdf.byteLength) },
        });
      }),
    },
  };
}

describe("paid toolkit PDF download", () => {
  it("serves the PDF only when the post-purchase token matches", async () => {
    const env = envWithPdf();
    const response = await handleToolkitPdf(
      new Request(`https://aisurfer.surf/api/toolkit-pdf?token=${TOOLKIT_PDF_TOKEN}`),
      env,
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/pdf");
    expect(response.headers.get("Content-Disposition")).toBe(`attachment; filename="${TOOLKIT_PDF_FILE_NAME}"`);
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    expect(response.headers.get("X-Robots-Tag")).toContain("noindex");
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(pdf);
    expect(env.ASSETS.fetch).toHaveBeenCalledOnce();
  });

  it("does not read the file when the token is missing or wrong", async () => {
    const env = envWithPdf();
    const missing = await handleToolkitPdf(new Request("https://aisurfer.surf/api/toolkit-pdf"), env);
    const wrong = await handleToolkitPdf(new Request("https://aisurfer.surf/api/toolkit-pdf?token=guess"), env);

    expect(missing.status).toBe(404);
    expect(wrong.status).toBe(404);
    expect(env.ASSETS.fetch).not.toHaveBeenCalled();
  });

  it("answers HEAD without a body for a valid token", async () => {
    const env = envWithPdf();
    const response = await handleToolkitPdf(
      new Request(`https://aisurfer.surf/api/toolkit-pdf?token=${TOOLKIT_PDF_TOKEN}`, { method: "HEAD" }),
      env,
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/pdf");
    expect(await response.text()).toBe("");
  });
});
