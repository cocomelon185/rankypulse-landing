import jsPDF from "jspdf";

export interface PdfAudit {
  domain: string;
  title: string;
  scope: string;
  score: number;
  scannedAt: string | null;
  evidence?: string[];
  findings: { title: string; detail: string }[];
}

export function createAuditPdf(
  audit: PdfAudit,
  branding: { agencyName?: string; logoUrl?: string | null; primaryColor: string }
) {
  const pdf = new jsPDF();
  const width = 174;
  const accent = /^#[0-9a-f]{6}$/i.test(branding.primaryColor) ? branding.primaryColor : "#4338ca";
  const brand = branding.agencyName?.trim() || "RankyPulse";
  let y = 20;

  function write(text: string, size: number, heading = false) {
    pdf.setFont("helvetica", heading ? "bold" : "normal");
    pdf.setFontSize(size);
    pdf.setTextColor(heading ? accent : "#20293a");
    const lines: string[] = pdf.splitTextToSize(text, width);
    for (const line of lines) {
      if (y > 274) {
        pdf.addPage();
        y = 20;
        pdf.setFont("helvetica", heading ? "bold" : "normal");
        pdf.setFontSize(size);
        pdf.setTextColor(heading ? accent : "#20293a");
      }
      pdf.text(line, 18, y);
      y += size * 0.48;
    }
    y += 3;
  }

  if (branding.logoUrl) {
    const { width: imageWidth, height: imageHeight } = pdf.getImageProperties(branding.logoUrl);
    const scale = Math.min(42 / imageWidth, 18 / imageHeight);
    pdf.addImage(branding.logoUrl, "", 18, y - 4, imageWidth * scale, imageHeight * scale);
    y += imageHeight * scale + 3;
  }

  write(brand, 14, true);
  write(audit.title, 23, true);
  write(audit.domain, 14);
  write(audit.scope, 11);
  if (audit.scannedAt) write(`Scanned: ${audit.scannedAt}`, 10);
  write(`Checklist score: ${audit.score}/100`, 13, true);
  if (audit.evidence?.length) {
    write("Scan evidence", 14, true);
    audit.evidence.forEach((entry) => write(entry, 10));
  }
  write("Findings", 14, true);
  if (!audit.findings.length) write("No findings recorded for this scan.", 11);
  for (const finding of audit.findings) {
    write(finding.title, 12, true);
    write(finding.detail, 10);
  }
  pdf.setProperties({ title: `${audit.title} - ${audit.domain}`, author: brand });
  return pdf;
}
