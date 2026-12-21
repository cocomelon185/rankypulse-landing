import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AgencySamplePreview } from "@/components/agency/AgencySamplePreview";

export const metadata: Metadata = {
  title: { absolute: "White Label SEO Audit Report Sample PDF | RankyPulse" },
  description: "Download a free sample SEO audit report PDF with customizable agency name and colors. See historical evidence, scan scope, priority findings and recommended fixes.",
  alternates: { canonical: "https://rankypulse.com/white-label-seo-audit-report-sample" },
  openGraph: { title: "White Label SEO Audit Report Sample PDF | RankyPulse", description: "Personalize and download a historical SEO audit sample, without signup.", url: "https://rankypulse.com/white-label-seo-audit-report-sample", images: ["/og.jpg"] },
};

export default function Page() {
  return <div className="min-h-screen bg-white text-slate-900"><Navbar/><main className="mx-auto max-w-5xl px-5 py-12 sm:px-8 lg:py-20">
    <header className="max-w-3xl"><h1 className="text-4xl font-bold tracking-tight sm:text-5xl">White-label SEO audit report sample PDF</h1><p className="mt-5 text-lg text-slate-600">See how a website review can be presented under your own agency name. This free sample includes recorded observations and a historical pricing finding from RankyPulse, not a fabricated client success story.</p><a className="mt-5 inline-block rounded-xl bg-indigo-700 px-5 py-3 font-semibold text-white" href="/free-branded-report">Use a real client homepage free · One PDF per account</a></header>
    <div className="mt-9"><AgencySamplePreview placement="sample"/></div>
    <section className="mt-14"><h2 className="text-3xl font-bold">Inside the report</h2><div className="mt-5 grid gap-4 sm:grid-cols-2">{[
      ["Scope and limitations","The sample records one fetched homepage and five sampled internal links. It is not a full technical audit."],
      ["Observed evidence","See page metadata, heading and canonical observations, alongside link response checks."],
      ["Priorities and affected pages","A historical pricing inconsistency demonstrates how to name an issue, connect it to affected pages and recommend a fix."],
      ["Review and next steps","Confirm changes on the live website, rerun the same checks and repeat unavailable measurements before drawing conclusions."]
    ].map(([title,detail])=><article className="rounded-xl border border-slate-200 p-5" key={title}><h3 className="font-semibold">{title}</h3><p className="mt-2 text-slate-600">{detail}</p></article>)}</div></section>
    <section className="mt-10 rounded-2xl bg-slate-100 p-6"><h2 className="text-2xl font-bold">Ready to check a client’s website?</h2><p className="mt-3 text-slate-600">Run a fresh homepage check. Free users can review findings; Pro accounts can export reports with their own agency name, logo and colors. The sample is not a current audit or an SEO performance guarantee.</p><div className="mt-5 flex flex-wrap gap-3"><Link className="rounded-xl bg-indigo-700 px-5 py-3 font-semibold text-white" href="/audit">Run a free check</Link><Link className="rounded-xl border border-slate-300 px-5 py-3 font-semibold" href="/pricing#pro">Get Agency Pro · $39 for 30 days</Link></div><Link href="/audit-methodology" className="mt-4 block text-indigo-700 underline">Read how audit scores and coverage work</Link></section>
  </main><Footer/></div>;
}
