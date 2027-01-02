import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { episodes } from "../public/episodes/catalog.js";
import { episodeSummaryHtml } from "./episode-summaries.mjs";
import { staticGa4Snippet } from "./static-ga4-snippet.mjs";

const site = "https://aisurfer.surf";
const root = new URL("..", import.meta.url).pathname;

const escapeHtml = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

function vttCues(text) {
  return text
    .split(/\n\n+/)
    .map((block) =>
      block
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line && line !== "WEBVTT" && !/^\d+$/.test(line) && !line.includes("-->"))
        .join(" "),
    )
    .filter(Boolean);
}

function uniqueTitles(titles) {
  const seen = new Set();
  return titles.filter((title) => {
    if (seen.has(title)) return false;
    seen.add(title);
    return true;
  });
}

function descriptionFor(episode, transcript) {
  const title = episode.title[0];
  if (episode.slug === "winter-wave" && transcript.length) {
    return "A Winter Wave on King Street, from the Ocean Tide Drop AI SURFER commercial series. English captions: snow on King Street, a Saturday booking request, and the free AI Wave Check.";
  }
  if (episode.slug === "black-friday") {
    return `${title}. An episode in the Ocean Tide Drop AI SURFER commercial series. The title marks this offer as expired.`;
  }
  return `${title}. An episode in the Ocean Tide Drop AI SURFER commercial series.`;
}

function pageHtml(episode, transcript) {
  const title = episode.title[0];
  const description = descriptionFor(episode, transcript);
  const url = `${site}/episodes/${episode.slug}/`;
  const videoPath = episode.video.en;
  const contentUrl = new URL(videoPath, site).href;
  const thumbnailUrl = new URL(episode.poster, site).href;
  const otherTitles = uniqueTitles(episode.title.slice(1)).filter((item) => item !== title);
  const languageVideos = Object.entries(episode.video).filter(([code]) => code !== "en");
  const video = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: title,
    description,
    thumbnailUrl,
    contentUrl,
    url,
    inLanguage: "en",
    publisher: {
      "@type": "Organization",
      name: "Ocean Tide Drop AI SURFER",
      url: `${site}/`,
    },
  };
  const track =
    episode.slug === "winter-wave"
      ? `\n          <track kind="captions" srclang="en" label="English" src="/christmas/Winter-Wave-Captions.vtt">`
      : "";
  const transcriptBlock = transcript.length
    ? `\n      <h2>English captions</h2>\n      <p>${escapeHtml(transcript.join(" "))}</p>`
    : "";
  const otherBlock = otherTitles.length
    ? `\n      <h2>Titles in other languages</h2>\n      <ul>\n${otherTitles.map((item) => `        <li>${escapeHtml(item)}</li>`).join("\n")}\n      </ul>`
    : "";
  const languageBlock = languageVideos.length
    ? `\n      <h2>Other language videos</h2>\n      <ul>\n${languageVideos.map(([code, path]) => `        <li><a href="${escapeHtml(path)}">${escapeHtml(code)}</a></li>`).join("\n")}\n      </ul>`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(title)} | AI SURFER Episodes</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="video.other">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${thumbnailUrl}">
  <link rel="stylesheet" href="/episodes/series.css">
  ${staticGa4Snippet.trim()}
  <script type="application/ld+json">
  ${JSON.stringify(video, null, 2)}
  </script>
</head>
<body>
  <header>
    <a href="/" id="home">Ocean Tide Drop · AI SURFER</a>
    <a href="/episodes/">All episodes</a>
  </header>
  <main>
    <p class="eyebrow">AI SURFER commercial series</p>
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(description)} Watch AI Fin’s coastal Christmas adventures and the Ocean Tide Drop AI SURFER commercial series, then take the free AI Wave Check if you want a practical first step.</p>
    <section class="feature">
      <video controls playsinline preload="none" poster="${escapeHtml(episode.poster)}" aria-label="${escapeHtml(title)}">
        <source src="${escapeHtml(videoPath)}" type="video/mp4">${track}
      </video>
      <div>
        <p>Episode ${episodes.indexOf(episode) + 1} of ${episodes.length}</p>
        <h2>${escapeHtml(title)}</h2>
        <a class="cta" href="/wave-check">Free AI Wave Check →</a>
      </div>
    </section>${episodeSummaryHtml(episode.slug)}
    ${transcriptBlock}${otherBlock}${languageBlock}
    <p><a href="/episodes/">Back to all episodes</a> · <a href="/blog/">AI and AEO guides</a></p>
  </main>
</body>
</html>
`;
}

function indexHtml(transcriptNote) {
  const cards = [...episodes].reverse().map((episode) => {
    const title = episode.title[0];
    return `    <a href="/episodes/${episode.slug}/">
      <img src="${escapeHtml(episode.poster)}" alt="" width="64" height="78">
      <span><small>Episode ${episodes.indexOf(episode) + 1}</small>${escapeHtml(title)}</span>
    </a>`;
  }).join("\n");

  return `<!doctype html>
<html lang="en" class="christmas-site christmas-editorial">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>AI SURFER Episodes | Ocean Tide Drop</title>
  <meta name="description" content="Watch AI Fin’s coastal Christmas adventures and the Ocean Tide Drop AI SURFER commercial series.">
  <meta property="og:url" content="${site}/episodes/">
  <meta property="og:title" content="AI SURFER Episodes">
  <meta property="og:description" content="Watch AI Fin’s coastal Christmas adventures and the Ocean Tide Drop AI SURFER commercial series.">
  <meta property="og:image" content="${site}/episodes/media/winter-wave.webp">
  <link rel="canonical" href="${site}/episodes/">
  <link rel="stylesheet" href="/episodes/series.css">
  <link rel="stylesheet" href="/christmas/theme.css">
  ${staticGa4Snippet.trim()}
</head>
<body>
  <header>
    <a href="/" id="home">Ocean Tide Drop · AI SURFER</a>
    <label>🌐 <select aria-label="Language / Idioma / Langue / Sprache" id="language"><option value="en">English</option><option value="es">Español</option><option value="fr">Français</option><option value="pt-BR">Português (Brasil)</option><option value="de">Deutsch</option></select></label>
  </header>
  <main>
    <h1>AI SURFER <em id="series">Episodes</em></h1>
    <p>${transcriptNote}</p>
    <section class="feature">
      <video controls playsinline preload="none" id="player"></video>
      <div>
        <p id="number"></p>
        <h2 id="title"></h2>
        <p id="edition"></p>
        <a class="cta" id="wave" href="/wave-check">Free AI Wave Check →</a>
      </div>
    </section>
    <nav id="published" aria-label="Episode pages">
${cards}
    </nav>
    <nav id="list" aria-label="Episodes"></nav>
  </main>
  <script type="module" src="/episodes/series.js?v=20261219"></script>
</body>
</html>
`;
}

function injectGa4(html) {
  if (html.includes("G-GVHNNP6Q6C") && html.includes("G-PB5GTDQHXT")) return html;
  if (!html.includes("</head>")) throw new Error("Missing </head>");
  return html.replace("</head>", `${staticGa4Snippet}</head>`);
}

function linkEpisodes(html) {
  if (html.includes('href="/episodes/"')) return html;
  return html.replace(
    /(<a href="\/blog\/">Our Journey<\/a>)(\s*)(<a href="\/wave-check">)/,
    '$1$2<a href="/episodes/">Episodes</a>$2$3',
  );
}

async function walkHtml(dir) {
  const { readdir } = await import("node:fs/promises");
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walkHtml(path));
    else if (entry.name.endsWith(".html")) files.push(path);
  }
  return files;
}

const transcript = vttCues(await readFile(join(root, "public/christmas/Winter-Wave-Captions.vtt"), "utf8"));

for (const episode of episodes) {
  const file = join(root, "public/episodes", episode.slug, "index.html");
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, pageHtml(episode, episode.slug === "winter-wave" ? transcript : []));
}

await writeFile(
  join(root, "public/episodes/index.html"),
  indexHtml(
    "Watch AI Fin’s coastal Christmas adventures and the Ocean Tide Drop AI SURFER commercial series. Each episode has its own page with a title, a description, and the video.",
  ),
);

for (const file of await walkHtml(join(root, "public/blog"))) {
  const html = linkEpisodes(injectGa4(await readFile(file, "utf8")));
  await writeFile(file, html);
}

const notFoundPath = join(root, "public/404.html");
const notFound = injectGa4(await readFile(notFoundPath, "utf8"));
await writeFile(notFoundPath, notFound.endsWith("\n") ? notFound : `${notFound}\n`);

const notFoundTs = join(root, "functions/not-found-page.ts");
let ts = await readFile(notFoundTs, "utf8");
const published = await readFile(notFoundPath, "utf8");
ts = ts.replace(/export const NOT_FOUND_HTML = `[\s\S]*?`;/, `export const NOT_FOUND_HTML = \`${published.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$/g, "\\$")}\`;`);
await writeFile(notFoundTs, ts);

console.log(`Wrote ${episodes.length} episode pages`);
