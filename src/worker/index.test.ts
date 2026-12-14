import { describe, expect, it, vi } from "vitest";
import worker from "./index";

function browserEnv(quickAction = vi.fn(async () => new Response("png", { status: 200 }))) {
  return { env: { BROWSER: { quickAction } }, quickAction };
}

describe("AI SURFER browser run", () => {
  it("screenshots the live site when no url is provided", async () => {
    const { env, quickAction } = browserEnv();

    const response = await worker.fetch(new Request("https://browser.example/screenshot"), env);

    expect(response.status).toBe(200);
    expect(quickAction).toHaveBeenCalledWith("screenshot", {
      url: "https://aisurfer.surf/",
      screenshotOptions: { fullPage: true },
    });
  });

  it("screenshots the www live host and rejects every other host", async () => {
    const allowed = browserEnv();
    const allowedResponse = await worker.fetch(
      new Request("https://browser.example/screenshot?url=https://www.aisurfer.surf/pricing"),
      allowed.env,
    );
    expect(allowedResponse.status).toBe(200);
    expect(allowed.quickAction).toHaveBeenCalledWith("screenshot", {
      url: "https://www.aisurfer.surf/pricing",
      screenshotOptions: { fullPage: true },
    });

    const blocked = browserEnv();
    const blockedResponse = await worker.fetch(
      new Request("https://browser.example/screenshot?url=https://otdaisurfer.surf/"),
      blocked.env,
    );
    expect(blockedResponse.status).toBe(403);
    expect(blocked.quickAction).not.toHaveBeenCalled();
  });

  it("describes the live screenshot route", async () => {
    const response = await worker.fetch(new Request("https://browser.example/"), { BROWSER: { quickAction: vi.fn() } });
    const body = await response.json();

    expect(body.routes).toContain("GET /screenshot?url=https://aisurfer.surf/");
  });
});
