"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useAuditStore } from "@/lib/use-audit";
import type { PdfAudit } from "@/lib/export-pdf";
import { ReportBrandingModal } from "./v2/ReportBrandingModal";

export function ExportPdfButton({ audit }: { audit: PdfAudit }) {
  const { data: session, status } = useSession();
  const [plan, setPlan] = useState<string | null>(null);
  const [planUnavailable, setPlanUnavailable] = useState(false);
  const [showBranding, setShowBranding] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState("");
  const branding = useAuditStore((store) => store.brandingConfig);
  const userId = session?.user?.id;

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    fetch("/api/user/plan", { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Plan lookup failed");
        const data = await response.json();
        if (!controller.signal.aborted) {
          setPlan(data.plan);
          setPlanUnavailable(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setPlanUnavailable(true);
      });
    return () => controller.abort();
  }, [userId]);

  if (status === "loading" || (status === "authenticated" && plan === null && !planUnavailable)) {
    return <span role="status" className="text-sm text-gray-400">Checking PDF access…</span>;
  }
  if (status !== "authenticated") {
    return <Link href={`/auth/signin?callbackUrl=${encodeURIComponent(`/report/${audit.domain}`)}`}>Sign in to export PDF</Link>;
  }
  if (planUnavailable) return <span role="status">PDF access could not be checked. Refresh to try again.</span>;
  if (plan !== "pro") return <Link href="/pricing">Export PDF (Pro)</Link>;

  const buttonClass = "rounded-lg border border-white/20 px-4 py-2 text-sm text-white disabled:opacity-60";

  async function exportPdf(share=false) {
    setExporting(true);
    setMessage("");
    try {
      const { createAuditPdf } = await import("@/lib/export-pdf");
      const doc=createAuditPdf(audit, branding);
      const filename="SEO_Audit_"+audit.domain.replace(/[^a-z0-9-]/gi,"_")+".pdf";
      if(share){
        const files=[new File([doc.output("blob")],filename,{type:"application/pdf"})];
        if(navigator.share && navigator.canShare?.({files})){
          try{await navigator.share({files,title:"SEO audit for "+audit.domain});setMessage("PDF handed to the share app.");return}
          catch(e){if(e instanceof Error && e.name==="AbortError"){setMessage("Sharing cancelled.");return}}
        }
      }
      doc.save(filename);
      setMessage(share?"File sharing unavailable. Download started. Attach the PDF to your email.":"PDF download started.");
    } catch {
      setMessage("Could not generate the PDF. Check the logo and try again.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className={buttonClass} onClick={() => setShowBranding(true)}>Report branding</button>
      <button type="button" className={buttonClass} disabled={exporting} onClick={() => void exportPdf()}>
        {exporting ? "Generating PDF…" : "Export PDF"}
      </button>
      <button type="button" className={buttonClass} disabled={exporting} onClick={()=>void exportPdf(true)}>Share PDF</button>
      <span role="status" className="text-sm text-gray-300">{message}</span>
      {showBranding && <ReportBrandingModal onClose={() => setShowBranding(false)} />}
    </div>
  );
}
