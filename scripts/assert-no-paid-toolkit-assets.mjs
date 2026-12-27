import { readdir, lstat, readFile } from "node:fs/promises";
import { join } from "node:path";
import { createHash } from "node:crypto";

const KNOWN_PAID_FILENAMES = new Set([
  "ai-wave-check-toolkit.pdf",
  "approved-28-page.pdf",
  "ai-wave-check-toolkit-and-visibility-report.pdf",
]);
const HISTORICAL = new Map([
  [2347010, "0df1403eaaa2109ed0070ccedab14ffd986fccabbb8f4ebee07a959c4c0c0ec7"],
  [372244, "5521d8aba0a11b8c863edfcff3743073904660e94c36c66b4f1be4cba360b594"],
  [660523, "ce72e0c83ba011fae6c0733cee77e59990669a4170586a990384676ddbba4969"],
  [1034582, "c84050b22f2374dcd55bcf49afda500249e63b0faf40f450da090fee252a1db9"],
]);

// The production invocation always uses the fixed historical fingerprints.
// Review any new asset separately before adding it to a public build.
export async function assertNoPaidToolkitAssets(root, knownPaidAssets = HISTORICAL) {
  async function scan(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isSymbolicLink()) throw new Error("Public output symlink: " + path);
      if (entry.name.toLowerCase() === "private-downloads" || KNOWN_PAID_FILENAMES.has(entry.name.toLowerCase())) {
        throw new Error("Paid Toolkit asset in public output: " + path);
      }
      if (entry.isDirectory()) await scan(path);
      else if (entry.isFile()) {
        const size = (await lstat(path)).size;
        if (knownPaidAssets.has(size) && createHash("sha256").update(await readFile(path)).digest("hex") === knownPaidAssets.get(size)) {
          throw new Error("Paid Toolkit asset fingerprint in public output: " + path);
        }
      } else throw new Error("Unsupported public output entry: " + path);
    }
  }
  if (!(await lstat(root)).isDirectory()) throw new Error("Expected build directory: " + root);
  await scan(root);
}
if (process.argv[1]?.endsWith("assert-no-paid-toolkit-assets.mjs")) {
  await assertNoPaidToolkitAssets(process.argv[2] || "public");
  console.log("No known paid Toolkit assets in " + (process.argv[2] || "public"));
}
