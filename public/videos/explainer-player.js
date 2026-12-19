export function attachExplainerPlayer(root) {
  const video = root.querySelector("video");
  const button = root.querySelector("[data-explainer-sound]");
  const slug = root.getAttribute("data-explainer") || "";
  if (!video) return () => {};

  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.setAttribute("playsinline", "");
  video.setAttribute("webkit-playsinline", "");
  video.controls = true;
  video.loop = false;
  video.removeAttribute("loop");
  if (!video.getAttribute("preload")) video.preload = "none";

  let completedPlays = 0;
  let sawPlay = false;
  let sawUnmute = false;
  let inView = false;
  const reduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const fire = (name) => {
    if (typeof window.gtag === "function") window.gtag("event", name, { page_slug: slug });
  };

  const start = () => {
    if (reduced || !inView || completedPlays >= 2) return;
    video.preload = "auto";
    const pending = video.play?.();
    if (pending && typeof pending.catch === "function") pending.catch(() => {});
  };

  const onPlay = () => {
    if (sawPlay) return;
    sawPlay = true;
    fire("video_play");
  };

  const onEnded = () => {
    completedPlays += 1;
    if (completedPlays >= 2 || !inView || reduced) return;
    video.currentTime = 0;
    start();
  };

  const onUnmute = () => {
    video.muted = false;
    if (video.volume === 0) video.volume = 1;
    if (button) button.hidden = true;
    if (sawUnmute) return;
    sawUnmute = true;
    fire("video_unmute");
  };

  video.addEventListener("play", onPlay);
  video.addEventListener("ended", onEnded);
  button?.addEventListener("click", onUnmute);

  if (typeof IntersectionObserver !== "function") {
    return () => {
      video.removeEventListener("play", onPlay);
      video.removeEventListener("ended", onEnded);
      button?.removeEventListener("click", onUnmute);
    };
  }

  const observer = new IntersectionObserver((entries) => {
    inView = entries.some((entry) => entry.isIntersecting);
    if (inView) start();
    else video.pause();
  }, { threshold: 0.5 });
  observer.observe(video);

  return () => {
    observer.disconnect();
    video.removeEventListener("play", onPlay);
    video.removeEventListener("ended", onEnded);
    button?.removeEventListener("click", onUnmute);
  };
}

export function initExplainerPlayers(root = document) {
  root.querySelectorAll("[data-explainer]").forEach((node) => {
    if (!(node instanceof HTMLElement) || node.dataset.explainerBound === "1") return;
    node.dataset.explainerBound = "1";
    attachExplainerPlayer(node);
  });
}
