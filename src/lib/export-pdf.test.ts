import { describe, expect, it } from "vitest";
import { createAuditPdf } from "./export-pdf";

describe("client audit PDF", () => {
  it("includes the supplied brand and paginates real findings", () => {
    const logo = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAMAAAACCAIAAAASFvFNAAAAFUlEQVR4nGN8ZhTFwMDAwMDAxAADABrMAXa9HFtBAAAAAElFTkSuQmCC";
    const pdf = createAuditPdf({
      domain: "example.com", title: "Full-site audit", scope: "55 pages analyzed",
      score: 81, scannedAt: "2026-12-08",
      findings: Array.from({ length: 55 }, (_, i) => ({
        title: `Finding ${i + 1}`, detail: `Observed HTTP 404 on /example-${i + 1}`,
      })),
    }, { agencyName: "Example Agency", logoUrl: logo, primaryColor: "#ff642d" });

    expect(pdf.getNumberOfPages()).toBeGreaterThan(1);
    const bytes = pdf.output();
    expect(bytes).toContain("Example Agency");
    expect(bytes).toContain("Finding 55");
    expect(bytes).toContain("/Subtype /Image");
    expect(bytes).toContain("Observed HTTP 404");
  });
});
