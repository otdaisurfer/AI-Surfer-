import { describe, expect, it, vi } from "vitest";
import { onRequest, redirectAliasHost } from "./_middleware";

describe("alias host redirect", () => {
  it.each([
    ["https://otdaisurfer.surf/", "https://aisurfer.surf/"],
    ["https://otdaisurfer.surf/about?utm_source=old", "https://aisurfer.surf/about?utm_source=old"],
    ["http://otdaisurfer.surf/pricing", "https://aisurfer.surf/pricing"],
    ["https://www.otdaisurfer.surf/wave-check", "https://aisurfer.surf/wave-check"],
    ["https://otdaisurfer.surf/api/toolkit-pdf?token=abc", "https://aisurfer.surf/api/toolkit-pdf?token=abc"],
  ])("301s %s to %s", (source, destination) => {
    const response = redirectAliasHost(new Request(source));
    expect(response?.status).toBe(301);
    expect(response?.headers.get("Location")).toBe(destination);
  });

  it("leaves aisurfer.surf requests alone", async () => {
    expect(redirectAliasHost(new Request("https://aisurfer.surf/about"))).toBeNull();
    const next = vi.fn(async () => new Response("ok", { status: 200 }));
    const response = await onRequest({
      request: new Request("https://aisurfer.surf/about"),
      next,
    });
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("ok");
    expect(next).toHaveBeenCalledOnce();
  });
});
