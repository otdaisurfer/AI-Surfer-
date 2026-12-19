import { webkit } from "playwright";

const base = process.argv[2] ?? process.env.EXPLAINER_BASE_URL ?? "http://127.0.0.1:4173";
const pages = [
  ["/", "homepage"],
  ["/wave-check", "wave-check"],
  ["/episodes/", "episodes"],
];

const browser = await webkit.launch();
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 2,
});
const page = await context.newPage();
const failures = [];

for (const [path, slug] of pages) {
  const url = new URL(path, base).toString();
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
    const figure = page.locator(`[data-explainer="${slug}"]`);
    await figure.scrollIntoViewIfNeeded();
    const video = figure.locator("video");
    await video.waitFor({ state: "visible" });
    await page.waitForFunction((name) => {
      const player = document.querySelector(`[data-explainer="${name}"] video`);
      return Boolean(player && player.readyState >= 1 && Number.isFinite(player.duration) && player.duration > 1);
    }, slug, { timeout: 20000 });

    const started = await video.evaluate((player) => player.currentTime);
    await page.waitForFunction(({ name, from }) => {
      const player = document.querySelector(`[data-explainer="${name}"] video`);
      return Boolean(player && !player.paused && player.muted && player.currentTime > from + 0.15);
    }, { name: slug, from: started }, { timeout: 15000 });

    await video.evaluate((player) => {
      player.dataset.seenEnd = "0";
      player.addEventListener("ended", () => {
        player.dataset.seenEnd = String(Number(player.dataset.seenEnd) + 1);
      });
      player.currentTime = Math.max(0, player.duration - 0.05);
    });
    await page.waitForFunction((name) => {
      const player = document.querySelector(`[data-explainer="${name}"] video`);
      return Boolean(player && Number(player.dataset.seenEnd) >= 1 && player.currentTime < 2 && !player.paused && !player.ended);
    }, slug, { timeout: 10000 });

    await video.evaluate((player) => {
      player.currentTime = Math.max(0, player.duration - 0.05);
    });
    await page.waitForFunction((name) => {
      const player = document.querySelector(`[data-explainer="${name}"] video`);
      return Boolean(player && Number(player.dataset.seenEnd) >= 2 && player.ended && player.paused);
    }, slug, { timeout: 10000 });
    await page.waitForTimeout(600);
    const stopped = await video.evaluate((player) => player.ended && player.paused && !player.loop);
    if (!stopped) throw new Error("video restarted after the second play");
    console.log(`ok ${slug} ${url}`);
  } catch (error) {
    const message = error instanceof Error ? error.message.split("\n")[0] : String(error);
    const state = await page.evaluate((name) => {
      const player = document.querySelector(`[data-explainer="${name}"] video`);
      if (!player) return { missing: true };
      return {
        paused: player.paused,
        muted: player.muted,
        ended: player.ended,
        time: player.currentTime,
        duration: player.duration,
        ready: player.readyState,
        seenEnd: player.dataset.seenEnd ?? null,
      };
    }, slug).catch(() => null);
    failures.push(`${slug}: ${message} ${JSON.stringify(state)}`);
    console.error(`fail ${slug}: ${message} ${JSON.stringify(state)}`);
  }
}

await browser.close();
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
