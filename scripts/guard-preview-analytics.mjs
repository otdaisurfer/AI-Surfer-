import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

// The same build runs on preview and production hosts. Keep production's
// existing tag and privacy controls, including the private-URL opt-out.
export async function guardPreviewAnalytics(directory) {
  for (const file of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, file.name);
    if (file.isDirectory()) {
      await guardPreviewAnalytics(path);
      continue;
    }
    if (!file.isFile() || !file.name.endsWith(".html")) continue;
    const html = await readFile(path, "utf8");
    if (html.includes("data-production-analytics")) continue;
    const guarded = html.replace(/<script\b[^>]*\bsrc=["']https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=G-GVHNNP6Q6C["'][^>]*>/i,
      tag => `<script data-production-analytics>
  if (!["aisurfer.surf", "www.aisurfer.surf"].includes(location.hostname) || navigator.webdriver) {
    window["ga-disable-G-GVHNNP6Q6C"] = true;
  }
</script>\n${tag}`);
    if (guarded !== html) await writeFile(path, guarded);
  }
}
