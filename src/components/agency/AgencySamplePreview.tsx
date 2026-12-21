"use client";

import { useState } from "react";
import { Download, FileCheck2 } from "lucide-react";
import { track } from "@/lib/analytics";

export function AgencySamplePreview({ placement }: { placement: "agency" | "freelancer" | "sample" }) {
  const [name, setName] = useState("");
  const [color, setColor] = useState("#006e65");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [made, setMade] = useState(false);
  const brand = name.trim() || "Northline Studio";

  async function download() {
    setMade(false);setBusy(true);
    setMessage("");
    try {
      const { createAgencySample } = await import("@/lib/agency-sample");
      createAgencySample({ agencyName: brand, primaryColor: color }).save("rankypulse-agency-sample.pdf");
      track("agency_sample_download", { placement, personalized: name.trim().length > 0 });
      setMade(true);setMessage("Sample PDF generated. Review it before sharing.");
    } catch {
      setMessage("Could not create the PDF. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="sample-preview-heading" className="grid gap-6 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-slate-900 md:grid-cols-2 md:p-8">
      <div>
        <h2 id="sample-preview-heading" className="text-2xl font-bold">Try your branding on a sample SEO audit</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">Personalize the agency name and accent color. The findings remain unchanged and the PDF is marked as a historical sample. No account, card, or email required.</p>
        <label htmlFor="sample-agency-name" className="mt-6 block text-sm font-semibold">Agency name (optional)</label>
        <input id="sample-agency-name" maxLength={70} value={name} onChange={e => setName(e.target.value)} placeholder="Northline Studio" className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900" />
        <label htmlFor="sample-brand-color" className="mt-4 block text-sm font-semibold">Brand color</label>
        <input id="sample-brand-color" type="color" value={color} onChange={e => setColor(e.target.value)} className="mt-2 h-10 w-16 rounded border border-slate-300 bg-white" />
        <p className="mt-2 text-xs text-slate-500">Personalization stays in this browser; only a non-identifying download event is tracked.</p>
        <button type="button" onClick={() => void download()} disabled={busy} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-4 py-3 font-semibold text-white hover:bg-indigo-800 disabled:opacity-60"><Download size={18}/>{busy ? "Generating…" : "Download sample PDF"}</button>
        <p className="mt-3 text-sm text-slate-600" role="status">{message}</p>
      </div>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-[#142c40] px-5 py-4 text-white" style={{borderBottom: `5px solid ${color}`}}><p className="break-words text-sm font-semibold">{brand}</p><p className="mt-1 text-xs text-slate-200">Historical sample · 18 Dec 2026</p></div>
        <div className="space-y-5 p-5">
          <div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Website review</p><p className="mt-1 text-2xl font-bold">rankypulse.com</p><p className="mt-2 text-sm text-slate-600">One homepage and five sampled links; not a current or complete site crawl.</p></div>
          <div className="rounded-lg bg-slate-100 p-4"><p className="flex items-center gap-2 font-semibold"><FileCheck2 size={17}/> Observed evidence</p><p className="mt-2 text-sm text-slate-600">Title, heading and canonical present; five sampled links returned HTTP 200. Mobile performance unavailable.</p></div>
          <div className="border-l-4 pl-3" style={{borderColor:color}}><p className="text-xs font-semibold uppercase text-slate-500">Historical finding · high priority</p><p className="mt-1 font-bold">Align public pricing</p><p className="mt-1 text-sm text-slate-600">Confirm published prices and terms match the checkout before inviting customers.</p></div>
          <p className="text-xs text-slate-500">Illustrated report preview — download for full scope, evidence and actions.</p>
        </div>
      </div>
    {made && <div className="rounded-xl bg-slate-900 p-5 text-white md:col-span-2" role="status"><strong>Ready to use your own client’s site?</strong><p className="my-2 text-sm">Agency Pro includes branded homepage PDFs, proposals and scheduled delivery. Pay $39 once for 30 days. No automatic renewal.</p><a className="inline-block rounded-lg bg-teal-300 px-4 py-3 font-bold text-slate-950" href="/pricing#pro" onClick={()=>track("agency_pro_click",{placement})}>Get Agency Pro →</a></div>}
    </section>
  );
}
