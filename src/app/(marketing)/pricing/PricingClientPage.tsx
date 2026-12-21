"use client";

import Demo from "./Demo";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { AgencyPilot } from "@/components/agency/AgencyPilot";
import { RazorpayCheckoutButton } from "@/components/RazorpayCheckoutButton";
import { track } from "@/lib/analytics";

export default function PricingClientPage() {
  const [currency, setCurrency] = useState<"USD" | "INR">("USD");
  const { status } = useSession();
  useEffect(() => { track("pricing_view", { source: "direct" }); }, []);
  return (
    <main className="min-h-screen bg-[#0d0f14] pb-16 pt-16 text-white">
      <div className="mx-auto max-w-5xl px-6 pt-10 text-center">
        <Link href="/" className="text-sm text-indigo-300 underline">Back to RankyPulse</Link>
        <h1 className="mt-5 text-4xl font-bold tracking-tight md:text-5xl">Choose how you work with clients</h1>
        <p className="mt-4 text-slate-300">Check one homepage for free, crawl a larger site with Starter or prepare client deliverables with Agency Pro.</p>
      </div>

      <section aria-labelledby="existing-access" className="mx-auto mt-10 max-w-5xl px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div><h2 id="existing-access" className="text-2xl font-bold">Compare plans</h2><p className="mt-1 text-sm text-slate-400">Pay once for Starter or Agency Pro. No automatic renewal.</p></div>
          <div className="flex gap-2" aria-label="Starter payment currency">
            <span className="self-center text-sm">Starter currency</span>{(["USD", "INR"] as const).map(c => <button key={c} type="button" aria-pressed={currency === c} onClick={() => setCurrency(c)} className={`rounded-lg border px-4 py-2 text-sm ${currency === c ? "border-indigo-400 bg-indigo-500/20" : "border-white/15"}`}>{c}</button>)}
          </div>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <article className="rounded-2xl border border-white/10 bg-[#151924] p-6">
            <h3 className="text-xl font-bold">Free homepage check</h3><p className="my-4 text-3xl font-bold">$0</p>
            <p className="mb-6 text-sm text-slate-300">No signup for homepage checks. With a free account, crawl up to 50 pages per run and create one branded homepage PDF.</p>
            <Link href="/audit" className="text-indigo-300 underline">Run a free check</Link><Link className="mt-3 block text-teal-300 underline" href="/free-branded-report">Create my free branded PDF</Link>
          </article>
          {([{ plan: "Starter", slug: "starter", usd: "$9", inr: "₹999", detail: "Crawl up to 100 reachable pages per run. Additional branded PDFs, proposals and lead forms require Pro." }] as const).map(p =>
            <article className="rounded-2xl border border-white/10 bg-[#151924] p-6" key={p.slug}>
              <h3 className="text-xl font-bold">{p.plan} pass</h3><p className="my-4 text-3xl font-bold">{currency === "USD" ? p.usd : p.inr}</p>
              <p className="text-sm text-slate-300">One payment for 31 days of access.</p><p className="mb-6 mt-2 text-sm text-slate-400">{p.detail}</p>
              {status === "authenticated" ? <RazorpayCheckoutButton plan={p.plan} planSlug={p.slug} currency={currency} onClick={() => track("checkout_start", { planId: p.slug, billingCycle: "monthly" })}>Purchase {p.plan} pass</RazorpayCheckoutButton> : <Link href="/auth/signin?callbackUrl=%2Fpricing" className="text-indigo-300 underline">Sign in to purchase</Link>}
            </article>
          )}
          <article className="rounded-2xl border border-indigo-400 bg-indigo-950 p-6"><h3 className="text-xl font-bold">Agency Pro</h3><p className="my-4 text-3xl font-bold">$39 <small className="text-sm">USD · 30 days · No auto-renewal</small></p><p className="mb-5 text-sm text-slate-200">Up to 1,000 pages per crawl, branded reports, scheduled delivery, proposals, comparisons and lead capture.</p><a className="underline" href="#pro" onClick={()=>track("agency_pro_click",{placement:"pricing"})}>Get Pro</a> · <a className="underline" href="#demo">Try demo</a></article>
        </div>
        <p className="mt-8 text-sm text-slate-400">Questions about access or payment? <a className="text-indigo-300 underline" href="mailto:support@rankypulse.com">Contact support</a>. Review the <Link className="text-indigo-300 underline" href="/terms">terms of service</Link> before purchase.</p>
      </section>
      <div id="pro"><AgencyPilot placement="pricing"/></div>
      <section id="watch" className="mx-auto max-w-4xl space-y-4 px-6 pt-12"><h2 className="text-3xl font-bold">From homepage audit to proposal in 60 seconds</h2>
        <video aria-label="Captioned, silent walkthrough of the agency workflow" className="w-full rounded-2xl border border-white/20" controls playsInline preload="none" poster="/agency-guide.jpg" onPlay={()=>track("agency_video_play")} onEnded={()=>track("agency_video_complete")} src="/agency-guide.mp4"/>
        <p className="text-sm text-slate-300">Silent walkthrough with on-screen text. Sign in, enter a public domain, choose your branding and save one free PDF. Pro adds proposals and scheduled reports.</p>
        <a className="inline-block rounded-xl bg-teal-300 px-5 py-3 font-bold text-slate-950" href="/free-branded-report">Create my first report free →</a>
        <div className="flex flex-wrap gap-5 text-sm text-indigo-200"><a className="underline" href="/compare/rankypulse-vs-seoptimer">Compare with SEOptimer</a><a className="underline" href="/compare/rankypulse-vs-seobility">Compare with Seobility</a></div></section>
      <Demo/>
    </main>
  );
}
