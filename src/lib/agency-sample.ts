import { jsPDF } from "jspdf";

// Historical observations from the public RankyPulse homepage scan on Dec 18, 2026.
// Fictional agency identity. Manual review findings are clearly separated from scan output.
export function createAgencySample() {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const navy = "#142c40", teal = "#006e65", gray = "#415a6a";
  const heading = (text: string, y: number, size = 19) => {
    pdf.setFont("helvetica", "bold"); pdf.setFontSize(size); pdf.setTextColor(navy);
    pdf.text(text, 19, y);
  };
  const body = (text: string, y: number, width = 172, size = 11) => {
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(size); pdf.setTextColor(gray);
    const lines = pdf.splitTextToSize(text, width);
    pdf.text(lines, 19, y, { lineHeightFactor: 1.45 });
    return y + lines.length * size * 0.353 * 1.45;
  };
  const page = (num: number, title: string) => {
    if (num > 1) pdf.addPage();
    pdf.setFillColor(navy); pdf.rect(0, 0, 210, 28, "F");
    pdf.setTextColor("#ffffff"); pdf.setFont("helvetica", "bold"); pdf.setFontSize(12);
    pdf.text("NORTHLINE STUDIO  /  SAMPLE AGENCY", 19, 16);
    pdf.setFontSize(8); pdf.text("ILLUSTRATIVE BRANDING", 191, 16, { align: "right" });
    heading(title, 44, 22);
    pdf.setDrawColor("#dce5e8"); pdf.line(19, 279, 191, 279);
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(8); pdf.setTextColor(gray);
    pdf.text("Sample only | rankypulse.com | Observations: 18 Dec 2026", 19, 285);
    pdf.text(String(num) + " / 3", 191, 285, { align: "right" });
  };
  page(1, "Website review");
  body("Client website: rankypulse.com  |  Prepared for a sample agency proposal", 54);
  pdf.setFillColor("#e9f5f1"); pdf.roundedRect(19, 67, 172, 35, 3, 3, "F");
  heading("100 / 100", 82, 28);
  pdf.setFont("helvetica", "normal"); pdf.setFontSize(10); pdf.setTextColor(teal);
  pdf.text("Homepage checklist score (limited scan)", 19 + 4, 94);
  heading("Scope and limitations", 118, 15);
  body("One fetched homepage and five sampled same-origin links. Mobile performance, LCP and CLS were unavailable. This score describes the observed checklist only; it cannot predict traffic or Google rankings.", 128);
  heading("Priority: align pricing", 167, 16);
  body("Manual review found different public prices on the homepage and pricing page. A pricing inconsistency can confuse potential customers. Confirm the actual offer and payment amount before promoting it.", 177);
  heading("Recommended next step", 218, 15);
  body("Review the published plans, checkout amounts and renewal terms together. Recheck the homepage and pricing page after release.", 228);
  page(2, "Observed evidence");
  body("These are recorded observations from the homepage scan, not a current live scan.", 55);
  const items = [
    ["Homepage title", "RankyPulse — Free SEO Audit & Fix Tool"],
    ["Headings", "One H1 element observed"],
    ["Structured metadata", "Canonical, Open Graph title and JSON-LD present"],
    ["Indexing directive", "No robots meta tag observed in the fetched HTML"],
    ["Sampled links (HTTP 200)", "/pricing, /auth/signin, /audit, /audit-methodology, /blog"],
    ["Mobile lab measurements", "Unavailable; do not infer a pass or fail"],
  ];
  let y = 75;
  for (const [label, value] of items) {
    pdf.setDrawColor("#dce5e8"); pdf.line(19, y - 5, 191, y - 5);
    heading(label, y, 12); y = body(value, y + 8) + 11;
  }
  page(3, "30-day action plan");
  body("Priorities below are recommendations based on the limited scan and manual review.", 55);
  heading("01   Week 1 — Resolve pricing", 76, 15);
  body("Homepage advertised $19 / $49; pricing page advertised $9 / $29. Confirm what checkout actually charges and display the same amounts and purchase terms across the site.", 87);
  heading("02   Week 2 — Measure performance", 131, 15);
  body("Repeat the mobile lab test when measurements can be retrieved. Inspect the reported bottleneck before claiming a performance improvement.", 142);
  heading("03   Weeks 3–4 — Verify the release", 183, 15);
  body("Run a fresh homepage check and compare the observed evidence. Review the pricing and payment journey on desktop and mobile. Record changes rather than promising rank gains.", 194);
  heading("Proposed agency follow-up", 238, 14);
  body("Agree on the scope of a deeper review with the client and schedule a follow-up after changes are published.", 248);
  pdf.setProperties({ title: "Sample agency website review", author: "Northline Studio (fictional sample)" });
  return pdf;
}
