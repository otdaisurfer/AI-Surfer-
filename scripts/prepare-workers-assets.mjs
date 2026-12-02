import { readFile, rm, writeFile } from "node:fs/promises";

// Workers config defines when to invoke the compiled Pages Functions.
await rm(new URL("../dist/_routes.json", import.meta.url), { force: true });

// Workers serves the SPA fallback through its asset configuration.
const redirectsPath = new URL("../dist/_redirects", import.meta.url);
const redirects = await readFile(redirectsPath, "utf8");
const workerRedirects = redirects
  .split(/\r?\n/)
  .filter((line) => !["/* /index.html 200", "/BingSiteAuth.xml /BingSiteAuth.xml 200"].includes(line.trim()))
  .join("\n");
await writeFile(redirectsPath, workerRedirects);
