import { describe, expect, it } from "vitest";
import { createAgencySample } from "./agency-sample";

describe("agency sample report", () => {
  it("labels fictional branding, scan scope, missing measurements and manual review", () => {
    const pdf = createAgencySample();
    expect(pdf.getNumberOfPages()).toBe(3);
    const contents = pdf.output();
    for (const text of ["SAMPLE AGENCY", "Unavailable", "100 / 100", "Manual review", "30-day action plan", "18 Dec 2026"]) {
      expect(contents).toContain(text);
    }
  });
});
