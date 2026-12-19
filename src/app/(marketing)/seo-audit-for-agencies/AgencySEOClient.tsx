import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AgencySamplePreview } from "@/components/agency/AgencySamplePreview";
import { AgencyPilot } from "@/components/agency/AgencyPilot";

export default function AgencySEOClient() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-6xl px-5 py-12 sm:px-8 lg:py-20">
        <header className="max-w-3xl">
          <p className="font-semibold text-indigo-700">SEO reporting for agencies</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">White-label SEO audit tool for agencies</h1>
          <p className="mt-5 text-lg leading-relaxed text-slate-600">Run a free homepage SEO audit, review the evidence and create client-ready, white-label PDF reports. Preview a branded report for your next discovery call before deciding whether Agency Pro fits your workflow.</p>
          <div className="mt-7 flex flex-wrap gap-3"><Link href="/audit" className="rounded-xl bg-indigo-700 px-5 py-3 font-semibold text-white">Run a free homepage check</Link><Link href="#report-sample" className="rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-800">Preview a sample report</Link></div>
          <p className="mt-3 text-sm text-slate-500">No card required for the free homepage check or sample.</p>
        </header>
        <div id="report-sample" className="mt-12 scroll-mt-24"><AgencySamplePreview placement="agency"/></div>
        <section className="mt-16">
          <h2 className="text-3xl font-bold">A repeatable workflow for winning and onboarding clients</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              ["1. Check a prospect’s homepage","Begin with publicly visible page elements and sampled link responses. A homepage check is not a full-site crawl."],
              ["2. Review the evidence","Confirm the important findings, explain what is known and what is unavailable, then agree on next actions."],
              ["3. Deliver your report","Pro accounts can export audit findings with agency branding. Review each affected page, recommendation and scope before sharing."]
            ].map(([title,detail])=><li key={title} className="rounded-xl border border-slate-200 p-5"><h3 className="font-bold">{title}</h3><p className="mt-2 text-sm leading-relaxed text-slate-600">{detail}</p></li>)}
          </ol>
        </section>
        <section className="mt-14 max-w-3xl space-y-5">
          <h2 className="text-2xl font-bold">What an audit report should show</h2>
          <ul className="list-disc space-y-2 pl-5 text-slate-700"><li>Scan date and scope, with the actual pages or links checked.</li><li>Observed metadata, headings and link results where available.</li><li>Prioritized findings with affected URLs and practical recommendations.</li><li>Missing measurements labeled as unavailable; no guaranteed search position or sales forecast.</li></ul>
          <p><Link href="/audit-methodology" className="font-semibold text-indigo-700 underline">Read the audit methodology</Link> to understand coverage and scoring.</p>
        </section>
        <AgencyPilot placement="agency"/>
        <section className="mt-6 max-w-3xl space-y-5">
          <h2 className="text-2xl font-bold">Frequently asked questions</h2>
          {[
            ["Can I download a sample without signing up?","Yes. Customize the sample name and accent color above and download the historical PDF without paying."],
            ["Can I use RankyPulse for client acquisition?","Use the free homepage check as a starting point, independently verify the findings, and discuss the proposed changes with the prospect."],
            ["Is the sample a live report for my website?","No. The sample uses recorded RankyPulse observations. Run a fresh audit for your own client’s site."],
            ["How do I get Agency Pro?","See the access options above. The sample and free homepage check remain available while one-time pilot checkout is being verified."]
          ].map(([q,a])=><details key={q} className="rounded-lg border border-slate-200 p-4"><summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-2 text-slate-600">{a}</p></details>)}
          <Link href="/seo-audit-for-freelancers" className="font-semibold text-indigo-700 underline">Working independently? Explore SEO reporting for freelancers.</Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}
