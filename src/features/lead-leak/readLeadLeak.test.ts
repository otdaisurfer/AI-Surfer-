import { describe, expect, it } from "vitest";
import { formatLeadLeakSummary, readLeadLeak, type LeadLeakAnswers } from "./readLeadLeak";

const base: LeadLeakAnswers = {
  source: "Website",
  responseTime: "Within 1 hour",
  owner: "Owner",
  followUps: "Two or three",
  conversion: "Booked appointment",
};

describe("readLeadLeak", () => {
  it("treats a next-day response as a follow-up speed leak", () => {
    const read = readLeadLeak({ ...base, responseTime: "Next day or later", followUps: "Four or more" });
    expect(read.headline).toBe("Here's where your leads are slipping:");
    expect(read.leak).toBe("follow-up speed and persistence");
    expect(read.suggestions).toHaveLength(3);
    expect(read.summary).toContain("Website");
    expect(read.summary).not.toMatch(/\d+%|guarantee|proven|clients/i);
  });

  it("treats one or no follow-ups as a persistence leak even when the first reply is fast", () => {
    const read = readLeadLeak({ ...base, responseTime: "Under 5 minutes", followUps: "None" });
    expect(read.leak).toBe("follow-up speed and persistence");
    expect(read.suggestions.some((item) => /two or three follow-ups/i.test(item))).toBe(true);
  });

  it("points a fast, persistent process at the next-step handoff", () => {
    const read = readLeadLeak(base);
    expect(read.leak).toBe("the handoff from a fast reply to a booked next step");
    expect(read.suggestions.join(" ")).toContain("Booked appointment");
    expect(read.suggestions.length).toBeGreaterThanOrEqual(2);
    expect(read.suggestions.length).toBeLessThanOrEqual(3);
  });

  it("flags an inconsistent process without inventing a statistic", () => {
    const read = readLeadLeak({ ...base, responseTime: "It varies", followUps: "No consistent process" });
    expect(read.leak).toBe("an inconsistent follow-up rhythm");
    expect(formatLeadLeakSummary({ ...base, responseTime: "It varies", followUps: "No consistent process" }, read)).toContain("It varies");
  });
});
