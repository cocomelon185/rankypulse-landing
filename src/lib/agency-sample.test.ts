import { describe, expect, it } from "vitest";
import { createAgencySample } from "./agency-sample";

describe("agency sample report", () => {
  it("labels fictional branding, scan scope, missing measurements and manual review", () => {
    const pdf = createAgencySample();
    expect(pdf.getNumberOfPages()).toBeGreaterThanOrEqual(2);
    const contents = pdf.output();
    for (const text of ["SAMPLE AGENCY", "Unavailable", "100/100", "Manual review", "Recommended first actions", "18 Dec 2026"]) {
      expect(contents).toContain(text);
    }
  });
  it("personalizes sample branding without changing evidence", () => {
    const pdf = createAgencySample({agencyName:"Example Studio", primaryColor:"#9f1239"}).output();
    expect(pdf).toContain("Example Studio");
    expect(pdf).toContain("SAMPLE AGENCY");
    expect(pdf).toContain("Align public pricing");
    expect(pdf).toContain("Unavailable");
  });
});
