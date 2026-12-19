import { readFileSync } from "node:fs";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ExplainerVideo from "./ExplainerVideo";

class FakeObserver {
  static latest: FakeObserver | undefined;
  callback: IntersectionObserverCallback;

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
    FakeObserver.latest = this;
  }

  observe(target: Element) {
    this.callback([{ isIntersecting: true, target } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
  }

  disconnect() {}

  unobserve() {}

  takeRecords() {
    return [];
  }
}

describe("ExplainerVideo", () => {
  let container: HTMLDivElement;
  let root: Root;
  const gtag = vi.fn();
  const play = vi.fn(() => Promise.resolve());
  const pause = vi.fn();

  function matchMedia(matches: boolean) {
    window.matchMedia = vi.fn().mockReturnValue({
      matches,
      addEventListener() {},
      removeEventListener() {},
    });
  }

  async function renderVideo() {
    await act(async () => root.render(<ExplainerVideo slug="wave-check" />));
  }

  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    window.gtag = gtag;
    vi.stubGlobal("IntersectionObserver", FakeObserver);
    matchMedia(false);
    HTMLMediaElement.prototype.play = play;
    HTMLMediaElement.prototype.pause = pause;
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    gtag.mockReset();
    play.mockClear();
    pause.mockClear();
    delete window.gtag;
    vi.unstubAllGlobals();
  });

  it("reserves a muted inline player with a sound button and no loop", async () => {
    await renderVideo();
    const video = container.querySelector("video");
    expect(video?.getAttribute("poster")).toBe("/videos/wave-check/poster.jpg");
    expect(video?.muted).toBe(true);
    expect(video?.loop).toBe(false);
    expect(video?.hasAttribute("controls")).toBe(true);
    expect(video?.hasAttribute("playsinline")).toBe(true);
    expect(video?.getAttribute("webkit-playsinline")).toBe("");
    expect(video?.autoplay).toBe(false);
    expect(video?.querySelector("track")?.getAttribute("src")).toBe("/videos/wave-check/captions.vtt");
    expect(container.querySelector("[data-explainer-sound]")?.textContent).toBe("Tap for sound");
    expect(container.textContent).toContain("See how it works (45 sec)");
  });

  it("starts when in view, fires video_play once, and stops after two plays", async () => {
    await renderVideo();
    const video = container.querySelector("video");
    expect(play).toHaveBeenCalledTimes(1);
    expect(video?.getAttribute("preload")).toBe("auto");

    await act(async () => video?.dispatchEvent(new Event("play")));
    await act(async () => video?.dispatchEvent(new Event("play")));
    expect(gtag).toHaveBeenCalledTimes(1);
    expect(gtag).toHaveBeenCalledWith("event", "video_play", expect.objectContaining({ page_slug: "wave-check" }));

    await act(async () => video?.dispatchEvent(new Event("ended")));
    expect(video?.currentTime).toBe(0);
    expect(play).toHaveBeenCalledTimes(2);

    await act(async () => video?.dispatchEvent(new Event("ended")));
    expect(play).toHaveBeenCalledTimes(2);
  });

  it("pauses off screen and does not autoplay when motion is reduced", async () => {
    await renderVideo();
    await act(async () => {
      FakeObserver.latest?.callback([{ isIntersecting: false } as IntersectionObserverEntry], FakeObserver.latest as unknown as IntersectionObserver);
    });
    expect(pause).toHaveBeenCalled();

    await act(async () => root.unmount());
    play.mockClear();
    matchMedia(true);
    root = createRoot(container);
    await renderVideo();
    expect(play).not.toHaveBeenCalled();
  });

  it("fires video_unmute once when sound is turned on", async () => {
    await renderVideo();
    const video = container.querySelector("video");
    const button = container.querySelector<HTMLButtonElement>("[data-explainer-sound]");
    await act(async () => button?.click());
    await act(async () => button?.click());
    expect(video?.muted).toBe(false);
    expect(button?.hidden).toBe(true);
    expect(gtag.mock.calls.filter((call) => call[1] === "video_unmute")).toEqual([
      ["event", "video_unmute", expect.objectContaining({ page_slug: "wave-check" })],
    ]);
  });

  it("uses the same player on the static blog and episodes pages", () => {
    for (const file of ["public/blog/index.html", "public/episodes/index.html"]) {
      const html = readFileSync(file, "utf8");
      expect(html).toContain('from "/videos/explainer-player.js"');
      expect(html).toContain("Tap for sound");
      expect(html).toContain("webkit-playsinline");
      expect(html).toContain("muted");
      expect(html).not.toMatch(/<video[^>]*\sloop[\s>]/);
    }
  });
});
