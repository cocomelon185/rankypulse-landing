import { jsPDF } from "jspdf";

export interface PdfFinding {
  title: string;
  detail: string;
  priority?: string;
  pages?: string[];
  recommendations?: string[];
}
export interface PdfAudit {
  domain: string;
  title: string;
  scope: string;
  score: number;
  scannedAt: string | null;
  evidence?: string[];
  findings: PdfFinding[];
  sampleLabel?: string;
}
export interface PdfBranding {
  agencyName?: string;
  contact?: string;
  logoUrl?: string | null;
  primaryColor: string;
}

const severityOrder: Record<string, number> = { critical: 0, high: 1, error: 1, medium: 2, warning: 2, low: 3, notice: 3, opportunity: 4 };

export function createAuditPdf(audit: PdfAudit, branding: PdfBranding) {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const accent = /^#[0-9a-f]{6}$/i.test(branding.primaryColor) ? branding.primaryColor : "#4338ca";
  const navy = "#142c40", ink = "#35495a", muted = "#526575";
  const brand = branding.agencyName?.trim() || "RankyPulse";
  const findings = [...audit.findings].sort((a,b) => (severityOrder[a.priority ?? ""] ?? 5) - (severityOrder[b.priority ?? ""] ?? 5));
  const clean = (value: string) => value.replace(/[\x00-\x1f\x7f]/g, " ").trim();
  let y = 42;
  const width = 172;
  function textStyle(size: number, bold: boolean, color: string) {
    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(size); pdf.setTextColor(color);
  }
  function header() {
    pdf.setFillColor(navy); pdf.rect(0,0,210,26,"F");
    pdf.setFillColor(accent); pdf.rect(0,26,210,2,"F");
    let tx = 19;
    if (branding.logoUrl) {
      const { width: iw, height: ih } = pdf.getImageProperties(branding.logoUrl);
      if (iw > 0 && ih > 0) {
        const scale = Math.min(28/iw, 16/ih);
        pdf.setFillColor("#ffffff"); pdf.roundedRect(17,4,32,18,2,2,"F");
        pdf.addImage(branding.logoUrl, "", 19, 5, iw*scale, ih*scale);
        tx = 54;
      }
    }
    textStyle(12,true,"#ffffff");
    const brandLines: string[] = pdf.splitTextToSize(clean(brand), 190-tx);
    pdf.text(brandLines.slice(0,2),tx,12,{lineHeightFactor:1.15});
    y = 42;
  }
  function nextPage() { pdf.addPage(); header(); }
  function ensure(mm: number) { if (y+mm>271) nextPage(); }
  function write(value: string, size=11, bold=false, color=ink, gap=3) {
    textStyle(size,bold,color);
    const lines: string[] = pdf.splitTextToSize(clean(value),width);
    const lineHeight = size*0.353*1.43;
    for (const line of lines) {
      if (y+lineHeight > 271) { nextPage(); textStyle(size,bold,color); }
      pdf.text(line,19,y); y += lineHeight;
    }
    y+=gap;
  }
  function section(title: string) {
    ensure(27);
    pdf.setFillColor(accent); pdf.rect(19,y-4,2,8,"F");
    textStyle(15,true,navy); pdf.text(title,24,y+1); y+=12;
  }
  header();
  if (audit.sampleLabel) write(audit.sampleLabel,9,true,muted);
  write(audit.title,24,true,navy,3);
  write(audit.domain,16,true,navy);
  write(audit.scannedAt ? "Scanned: "+audit.scannedAt : "Scan date unavailable",10,false,muted);
  if (branding.contact?.trim()) write("Agency contact: "+branding.contact,10,false,muted);
  ensure(45);
  pdf.setFillColor("#edf3f5"); pdf.roundedRect(19,y-5,width,34,3,3,"F");
  textStyle(24,true,navy);
  const score = Number.isFinite(audit.score) && audit.score>=0 && audit.score<=100 ? `${audit.score}/100` : "Unavailable";
  pdf.text(score,25,y+8);
  textStyle(10,false,ink); pdf.text("Checklist score | limited to scan coverage",25,y+17);
  pdf.text(`${findings.length} recorded finding categories`,25,y+23);
  y+=42;
  section("Scope and limitations");
  write(audit.scope);
  write("The score summarizes the checks performed. It does not predict rankings, traffic or sales. Unavailable measurements cannot be interpreted as passing checks.");
  section("Recommended first actions");
  if (!findings.length) write("No findings recorded within the scanned scope. Review any unavailable measurements and repeat the scan after material website changes.");
  else for (const item of findings.slice(0,3)) {
    ensure(21);
    write((item.priority ? item.priority.toUpperCase()+" | " : "")+item.title,11,true,navy,1);
    write(item.recommendations?.[0] || "Review the affected pages and verify the observation before making changes.",10,false,ink,3);
  }
  nextPage();
  section("Observed evidence");
  if (!audit.evidence?.length) write("Individual URL measurements were not included in this export. Refer to the crawl for detailed page-level evidence.");
  else for (const entry of audit.evidence) write(entry,10);
  section("Detailed findings");
  if (!findings.length) write("No findings recorded for this scan.");
  findings.forEach((finding, i) => {
    ensure(27);
    write(`${i+1}. ${finding.title}`,13,true,navy,1);
    if (finding.priority) write("Priority: "+finding.priority,9,true,muted,1);
    write(finding.detail,10.5);
    for (const url of finding.pages ?? []) write("Affected page: "+url,9,false,muted,1);
    for (const recommendation of finding.recommendations ?? []) write("Recommended action: "+recommendation,10);
    y+=3;
  });
  section("Review after implementation");
  write("Re-run the same checks, compare the evidence and confirm that each affected page resolves the issue. Where data was unavailable, repeat the measurement before drawing conclusions.");
  if (branding.contact?.trim()) write("Questions or next steps: "+branding.contact,10,true,navy);
  const count=pdf.getNumberOfPages();
  for(let i=1;i<=count;i++){
    pdf.setPage(i);
    pdf.setDrawColor("#dae3e8");pdf.line(19,279,191,279);
    textStyle(8,false,muted);pdf.text("Website audit | "+(audit.sampleLabel ? "Illustrative sample" : "Recorded scan"),19,285);
    pdf.text(`${i} / ${count}`,191,285,{align:"right"});
  }
  pdf.setProperties({ title: `${audit.title} - ${audit.domain}`, author: brand });
  return pdf;
}
