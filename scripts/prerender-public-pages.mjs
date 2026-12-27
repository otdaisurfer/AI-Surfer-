import { mkdir, readFile, writeFile } from "node:fs/promises";
import { relative, resolve } from "node:path";
import { createServer } from "vite";
import { addPathMeta, applyPageHead, injectRoot, makeSpaShell, privatePages, publicPages } from "./build-page-metadata.mjs";

if (typeof globalThis.localStorage === "undefined") {
  const memory = new Map();
  globalThis.localStorage = {
    getItem: (key) => (memory.has(key) ? memory.get(key) : null),
    setItem: (key, value) => memory.set(key, String(value)),
    removeItem: (key) => memory.delete(key),
    clear: () => memory.clear(),
    key: (index) => [...memory.keys()][index] ?? null,
    get length() { return memory.size; },
  };
}

const root = process.cwd();
const manifestPath = await findManifest();
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const template = await readFile("dist/index.html", "utf8");
await writeFile("dist/_shell.html", makeSpaShell(template));

const vite = await createServer({
  configFile: resolve(root, "vite.config.ts"),
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "warn",
  plugins: [manifestAssetPlugin(manifest)],
});

try {
  const { renderPublicPage } = await vite.ssrLoadModule("/src/prerender/renderPublicPage.tsx");
  const { homepageFaqHead } = await vite.ssrLoadModule("/src/pages/home/homepageFaq.ts");
  const { homepageEntityHead } = await vite.ssrLoadModule("/src/pages/home/homepageSchema.ts");
  const { aeoWaveAuditHead } = await vite.ssrLoadModule("/src/pages/aeo-wave-audit/aeoWaveAuditFaq.ts");
  const { contactFaqHead } = await vite.ssrLoadModule("/src/pages/contact/contactFaq.ts");
  const products = JSON.parse(await readFile("src/pages/products/walkthroughs.json", "utf8"));
  await mkdir("dist/products", { recursive: true });
  const pages = [
    ...products.map(item => ({ pathname: `/products/${item.slug}`, file: `products/${item.slug}.html`, meta: [item.name, item.step] })),
    { pathname: "/", file: "index.html" },
    ...Object.entries(publicPages).map(([slug, meta]) => ({ pathname: `/${slug}`, file: `${slug}.html`, meta, robots: undefined })),
    ...Object.entries(privatePages).map(([slug, meta]) => ({ pathname: `/${slug}`, file: `${slug}.html`, meta, robots: "noindex, nofollow" })),
  ];

  for (const page of pages) {
    const rendered = renderPublicPage(page.pathname);
    const body = rendered.body;
    let html = template;
    if (rendered.headLinks) {
      html = html.replace("</head>", `    ${rendered.headLinks}\n  </head>`);
    }
    if (page.meta) {
      const [label, description, fullTitle] = page.meta;
      html = applyPageHead(html, page.pathname.slice(1), label, description, page.robots, fullTitle);
    } else {
      html = addPathMeta(html, page.pathname);
    }
    if (page.pathname === "/") {
      if (!html.includes("</head>")) throw new Error("Homepage is missing </head>");
      html = html.replace("</head>", `    ${homepageEntityHead()}\n    ${homepageFaqHead()}\n  </head>`);
    }
    if (page.pathname === "/aeo-wave-audit") {
      if (!html.includes("</head>")) throw new Error("AEO Wave Audit page is missing </head>");
      html = html.replace("</head>", `    ${aeoWaveAuditHead()}\n  </head>`);
    }
    if (page.pathname === "/contact") {
      if (!html.includes("</head>")) throw new Error("Contact page is missing </head>");
      html = html.replace("</head>", `    ${contactFaqHead()}\n  </head>`);
    }
    html = injectRoot(html, body);
    assertPrerender(html, page.pathname);
    await writeFile(`dist/${page.file}`, html);
  }
} finally {
  await vite.close();
}

function textOutsideTags(html) {
  let text = "";
  let inTag = false;
  for (const char of html) {
    if (char === "<") inTag = true;
    else if (char === ">") inTag = false;
    else if (!inTag) text += char;
  }
  return text;
}

function assertPrerender(html, pathname) {
  if (!html.includes(`<meta name="aisurfer-path" content="${pathname}" />`)) {
    throw new Error(`${pathname} is missing its content path marker`);
  }
  if (!html.includes('type="module"')) throw new Error(`${pathname} is missing the app module script`);
  const start = html.indexOf('<div id="root">');
  const end = html.lastIndexOf("</div>");
  const inner = start >= 0 && end > start ? html.slice(start + '<div id="root">'.length, end) : "";
  if (textOutsideTags(inner).trim().length < 80) {
    throw new Error(`${pathname} prerendered without readable body content`);
  }
  for (const block of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    JSON.parse(block[1]);
  }
}

async function findManifest() {
  for (const candidate of ["dist/.vite/manifest.json", "dist/manifest.json"]) {
    try {
      await readFile(candidate, "utf8");
      return candidate;
    } catch { /* try the next Vite manifest location */ }
  }
  throw new Error("Vite build manifest was not found. Enable build.manifest and run vite build first.");
}

function manifestAssetPlugin(assetManifest) {
  const assetPattern = /\.(?:png|jpe?g|gif|webp|svg|avif)$/i;
  return {
    name: "prerender-manifest-assets",
    enforce: "pre",
    async resolveId(source, importer, options) {
      if (!importer || source.startsWith("\0") || !assetPattern.test(source.split("?")[0])) return null;
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      if (!resolved || resolved.id.startsWith("\0")) return null;
      return `\0manifest-asset:${resolved.id.split("?")[0]}`;
    },
    load(id) {
      if (!id.startsWith("\0manifest-asset:")) return null;
      const rel = relative(root, id.slice("\0manifest-asset:".length)).replaceAll("\\", "/");
      const entry = assetManifest[rel] ?? Object.values(assetManifest).find((item) => item.src === rel);
      if (!entry?.file) throw new Error(`No build manifest entry for ${rel}`);
      return `export default ${JSON.stringify(`/${entry.file}`)};`;
    },
  };
}
