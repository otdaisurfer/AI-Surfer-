import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("WaveAudit save confirmation", () => {
  it("still unlocks results after a lead-save attempt, even when confirmation fails", () => {
    const sourcePath = resolve(process.cwd(), "src/pages/wave-audit/WaveAudit.tsx");
    const source = readFileSync(sourcePath, "utf8");
    const submitStart = source.indexOf("const submitLead");
    const retryStart = source.indexOf("const retryLeadSave");
    const submitBody = source.slice(submitStart, retryStart);

    const saveAwait = submitBody.indexOf("await saveWaveAuditLead");
    const submitted = submitBody.indexOf("setSubmitted(true)");

    expect(saveAwait).toBeGreaterThanOrEqual(0);
    expect(submitted).toBeGreaterThan(saveAwait);
    expect(submitBody).toContain("Your results and the $67 Toolkit are still available below.");
  });
});
