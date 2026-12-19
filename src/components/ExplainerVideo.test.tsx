import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ExplainerVideo from "./ExplainerVideo";

describe("ExplainerVideo", () => {
  let container: HTMLDivElement;
  let root: Root;
  const gtag = vi.fn();

  beforeEach(async () => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    window.gtag = gtag;
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => root.render(<ExplainerVideo slug="wave-check" />));
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    gtag.mockReset();
    delete window.gtag;
  });

  it("reserves a 16:9 player with poster, captions, and no preload", () => {
    const video = container.querySelector("video");
    expect(video?.getAttribute("preload")).toBe("none");
    expect(video?.getAttribute("poster")).toBe("/videos/wave-check/poster.jpg");
    expect(video?.hasAttribute("controls")).toBe(true);
    expect(video?.hasAttribute("playsinline")).toBe(true);
    expect(video?.querySelector("track")?.getAttribute("src")).toBe("/videos/wave-check/captions.vtt");
    expect(container.textContent).toContain("See how it works (45 sec)");
  });

  it("fires video_play once when playback starts", async () => {
    const video = container.querySelector("video");
    await act(async () => video?.dispatchEvent(new Event("play")));
    await act(async () => video?.dispatchEvent(new Event("play")));
    expect(gtag).toHaveBeenCalledTimes(1);
    expect(gtag).toHaveBeenCalledWith("event", "video_play", expect.objectContaining({ page_slug: "wave-check" }));
  });
});
