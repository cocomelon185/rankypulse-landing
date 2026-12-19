import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AgencySamplePreview } from "@/components/agency/AgencySamplePreview";
import { AgencyPilot } from "@/components/agency/AgencyPilot";

export default function FreelancerSEOClient() {
  return <div className="min-h-screen bg-white text-slate-900"><Navbar/><main className="mx-auto max-w-5xl px-5 py-12 sm:px-8 lg:py-20">
    <header className="max-w-3xl"><p className="font-semibold text-indigo-700">For independent SEO consultants</p><h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">SEO audit reports for freelancers</h1><p className="mt-5 text-lg text-slate-600">Scope client work with an evidence-based homepage check, explain your priorities in plain language, and deliver a branded report when the account includes Pro PDF access.</p><Link href="/audit" className="mt-6 inline-block rounded-xl bg-indigo-700 px-5 py-3 font-semibold text-white">Try a free homepage check</Link></header>
    <section className="mt-12 grid gap-5 md:grid-cols-2"><article className="rounded-xl border border-slate-200 p-6"><h2 className="text-xl font-bold">Before a discovery call</h2><p className="mt-3 text-slate-600">Check the prospect's homepage. Choose a few verified findings to discuss, name the affected URLs, and make clear which checks need a deeper crawl or manual review.</p></article><article className="rounded-xl border border-slate-200 p-6"><h2 className="text-xl font-bold">After the engagement begins</h2><p className="mt-3 text-slate-600">Review the findings, agree a prioritized scope, and compare repeat scans with the same coverage after fixes. Do not promise traffic increases based on a checklist score.</p></article></section>
    <div className="mt-12"><AgencySamplePreview placement="freelancer"/></div><AgencyPilot placement="freelancer"/>
    <section className="max-w-3xl space-y-3"><h2 className="text-2xl font-bold">What to include in your client deliverable</h2><p className="text-slate-600">Keep the date, URLs, scope, evidence, proposed changes and verification steps together. Use the same checklist in your follow-up audit. When data is unavailable, say so.</p><Link href="/audit-methodology" className="text-indigo-700 underline">Audit methodology</Link><p><Link href="/seo-audit-for-agencies" className="text-indigo-700 underline">See the agency reporting workflow</Link></p></section>
  </main><Footer/></div>;
}
