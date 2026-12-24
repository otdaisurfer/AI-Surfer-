import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { assertNoPaidToolkitAssets } from "./assert-no-paid-toolkit-assets.mjs";
test("build guard accepts clean public content and rejects both paid filenames and private-downloads", async () => {
  const root = await mkdtemp(join(tmpdir(), "toolkit-build-guard-"));
  try {
    await mkdir(join(root, "downloads"));
    await writeFile(join(root, "downloads", "free-resource.pdf"), "synthetic");
    await assertNoPaidToolkitAssets(root);
    for (const name of ["AI-Wave-Check-Toolkit.pdf", "AI-Wave-Check-Toolkit-and-Visibility-Report.pdf"]) {
      const file = join(root, "downloads", name);
      await writeFile(file, "synthetic");
      await assert.rejects(assertNoPaidToolkitAssets(root), /Paid Toolkit asset/);
      await rm(file);
    }
    await mkdir(join(root, "private-downloads"));
    await writeFile(join(root, "private-downloads", "renamed.pdf"), "synthetic");
    await assert.rejects(assertNoPaidToolkitAssets(root), /Paid Toolkit asset/);
  } finally { await rm(root, { recursive: true, force: true }); }
});
test("rejects renamed paid bytes, uppercase filenames, and public symlinks", async () => {
  const root = await mkdtemp(join(tmpdir(), "toolkit-fingerprint-"));
  try {
    const { createHash } = await import("node:crypto");
    const bytes = Buffer.from("synthetic historical paid asset");
    const known = new Map([[bytes.length, createHash("sha256").update(bytes).digest("hex")]]);
    const renamed = join(root, "renamed.bin");
    await writeFile(renamed, bytes);
    await assert.rejects(assertNoPaidToolkitAssets(root, known), /fingerprint/);
    await rm(renamed);
    await writeFile(join(root, "AI-WAVE-CHECK-TOOLKIT.PDF"), "synthetic");
    await assert.rejects(assertNoPaidToolkitAssets(root), /Paid Toolkit asset/);
    await rm(join(root, "AI-WAVE-CHECK-TOOLKIT.PDF"));
    await symlink("/nonexistent", join(root, "alias"));
    await assert.rejects(assertNoPaidToolkitAssets(root), /symlink/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

// When locally supplied, the approved paid master must fail the production guard under a different filename.
test("the approved paid master cannot enter public output under a different name", async (t) => {
  const source = process.env.PRIVATE_TEST_PDF;
  if (!source) return t.skip("Private fixture not available; no paid file is included in CI");
  const root = await mkdtemp(join(tmpdir(), "toolkit-approved-fingerprint-"));
  try {
    const { copyFile } = await import("node:fs/promises");
    await copyFile(source, join(root, "renamed.bin"));
    await assert.rejects(assertNoPaidToolkitAssets(root), /fingerprint/);
  } finally { await rm(root, { recursive: true, force: true }); }
});
