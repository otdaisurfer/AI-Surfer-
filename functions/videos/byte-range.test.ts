import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { VIDEO_SECURITY_HEADERS, buildRangedMediaResponse, parseByteRange, readByteRange } from "./byte-range";
import { handleVideoRequest, resetVideoGuardsForTests } from "./[[path]]";

const bytes = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);

function request(range?: string, method = "GET") {
  return new Request("https://aisurfer.surf/videos/homepage/video.mp4", {
    method,
    headers: range ? { Range: range } : undefined,
  });
}

function assetResponse(body: BodyInit | null, size = bytes.byteLength, contentType = "video/mp4") {
  return new Response(body, {
    status: 200,
    headers: { "Content-Type": contentType, "Content-Length": String(size) },
  });
}

function countingStream(size: number, chunkSize: number) {
  let produced = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (produced >= size) {
        controller.close();
        return;
      }
      const length = Math.min(chunkSize, size - produced);
      const chunk = new Uint8Array(length);
      for (let index = 0; index < length; index += 1) chunk[index] = (produced + index) % 256;
      produced += length;
      controller.enqueue(chunk);
    },
  });
  return { stream, produced: () => produced };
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
    const response = await buildRangedMediaResponse(request("bytes=0-1"), assetResponse(bytes), "video/mp4");
    expect(response.status).toBe(206);
    expect(response.headers.get("Accept-Ranges")).toBe("bytes");
    expect(response.headers.get("Content-Range")).toBe("bytes 0-1/10");
    expect(response.headers.get("Content-Length")).toBe("2");
    expect(response.headers.get("Content-Security-Policy")).toContain("media-src 'self'");
    expect(Array.from(new Uint8Array(await response.arrayBuffer()))).toEqual([0, 1]);
  });

  it("stops reading a small range before the rest of the file", async () => {
    const source = countingStream(10_000, 1000);
    const slice = await readByteRange(source.stream, 0, 1);
    expect(Array.from(slice)).toEqual([0, 1]);
    expect(source.produced()).toBe(1000);
  });

  it("answers a full GET with Accept-Ranges and the whole file", async () => {
    const response = await buildRangedMediaResponse(request(), assetResponse(bytes), "video/mp4");
    expect(response.status).toBe(200);
    expect(response.headers.get("Accept-Ranges")).toBe("bytes");
    expect(response.headers.get("Content-Length")).toBe("10");
    expect((await response.arrayBuffer()).byteLength).toBe(10);
  });

  it("answers HEAD without a body", async () => {
    const source = countingStream(10_000, 1000);
    const response = await buildRangedMediaResponse(
      request("bytes=0-1", "HEAD"),
      new Response(source.stream, { headers: { "Content-Length": "10000", "Content-Type": "video/mp4" } }),
      "video/mp4",
    );
    expect(response.status).toBe(206);
    expect(response.headers.get("Content-Range")).toBe("bytes 0-1/10000");
    expect(await response.arrayBuffer()).toEqual(new ArrayBuffer(0));
    expect(source.produced()).toBe(0);
  });

  it("rejects a range past the end", async () => {
    const response = await buildRangedMediaResponse(request("bytes=20-30"), assetResponse(bytes), "video/mp4");
    expect(response.status).toBe(416);
    expect(response.headers.get("Content-Range")).toBe("bytes */10");
  });
});

describe("video request guard", () => {
  afterEach(() => resetVideoGuardsForTests());

  it("learns the length when the asset does not send one", async () => {
    let produced = 0;
    const fetchAsset = async () => {
      produced = 0;
      const stream = new ReadableStream<Uint8Array>({
        pull(controller) {
          if (produced >= 5) {
            controller.close();
            return;
          }
          controller.enqueue(new Uint8Array([produced]));
          produced += 1;
        },
      });
      return new Response(stream, { headers: { "content-type": "video/mp4" } });
    };

    const first = await handleVideoRequest(request("bytes=0-1"), fetchAsset);
    expect(first.status).toBe(206);
    expect(first.headers.get("content-range")).toBe("bytes 0-1/5");
    expect(first.headers.get("x-aisurfer-media-size")).toBeNull();
    expect(Array.from(new Uint8Array(await first.arrayBuffer()))).toEqual([0, 1]);

    const second = await handleVideoRequest(request("bytes=0-1"), fetchAsset);
    expect(second.status).toBe(206);
    expect(second.headers.get("content-range")).toBe("bytes 0-1/5");
    expect(produced).toBeLessThan(5);
  });

  it("limits a burst of range reads from one address", async () => {
    const fetchAsset = async () => assetResponse(bytes);
    let limited = 0;
    for (let attempt = 0; attempt < 190; attempt += 1) {
      const response = await handleVideoRequest(request("bytes=0-1", "GET"), fetchAsset);
      if (response.status === 429) limited += 1;
    }
    expect(limited).toBeGreaterThan(0);
  });
});
