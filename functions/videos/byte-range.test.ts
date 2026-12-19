import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { VIDEO_SECURITY_HEADERS, buildRangedMediaResponse, parseByteRange } from "./byte-range";

const bytes = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);

function request(range?: string, method = "GET") {
  return new Request("https://aisurfer.surf/videos/homepage/video.mp4", {
    method,
    headers: range ? { Range: range } : undefined,
  });
}

describe("explainer video byte ranges", () => {
  it("keeps the site content security policy on video responses", () => {
    const headers = readFileSync("public/_headers", "utf8");
    expect(headers).toContain(`Content-Security-Policy: ${VIDEO_SECURITY_HEADERS["Content-Security-Policy"]}`);
    expect(headers).toContain("media-src 'self' blob: https:");
  });

  it("does not let Pages Functions skip /videos mp4 files", () => {
    const routes = JSON.parse(readFileSync("public/_routes.json", "utf8")) as { exclude: string[] };
    expect(routes.exclude).not.toContain("/*.mp4");
    expect(routes.exclude).not.toContain("/videos/*");
  });

  it("parses open, closed, and suffix ranges", () => {
    expect(parseByteRange("bytes=0-1", 10)).toEqual({ start: 0, end: 1 });
    expect(parseByteRange("bytes=2-", 10)).toEqual({ start: 2, end: 9 });
    expect(parseByteRange("bytes=-3", 10)).toEqual({ start: 7, end: 9 });
    expect(parseByteRange("bytes=10-11", 10)).toBeNull();
  });

  it("answers a range with 206 and only those bytes", async () => {
    const response = buildRangedMediaResponse(request("bytes=0-1"), bytes, "video/mp4");
    expect(response.status).toBe(206);
    expect(response.headers.get("Accept-Ranges")).toBe("bytes");
    expect(response.headers.get("Content-Range")).toBe("bytes 0-1/10");
    expect(response.headers.get("Content-Length")).toBe("2");
    expect(response.headers.get("Content-Security-Policy")).toContain("media-src 'self'");
    expect(Array.from(new Uint8Array(await response.arrayBuffer()))).toEqual([0, 1]);
  });

  it("answers a full GET with Accept-Ranges and the whole file", async () => {
    const response = buildRangedMediaResponse(request(), bytes, "video/mp4");
    expect(response.status).toBe(200);
    expect(response.headers.get("Accept-Ranges")).toBe("bytes");
    expect(response.headers.get("Content-Length")).toBe("10");
    expect((await response.arrayBuffer()).byteLength).toBe(10);
  });

  it("rejects a range past the end", () => {
    const response = buildRangedMediaResponse(request("bytes=20-30"), bytes, "video/mp4");
    expect(response.status).toBe(416);
    expect(response.headers.get("Content-Range")).toBe("bytes */10");
  });
});
