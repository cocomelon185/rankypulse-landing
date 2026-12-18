"use client";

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
        <h1 className="mt-5 text-4xl font-bold tracking-tight md:text-5xl">SEO audit and reporting plans</h1>
        <p className="mt-4 text-slate-300">Try a free homepage check, download our agency sample or purchase an existing access pass.</p>
      </div>
      <AgencyPilot placement="pricing" />
      <section aria-labelledby="existing-access" className="mx-auto max-w-5xl px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div><h2 id="existing-access" className="text-2xl font-bold">Available today</h2><p className="mt-1 text-sm text-slate-400">Existing paid access uses a one-time payment for a fixed period. No automatic renewal.</p></div>
          <div className="flex gap-2" aria-label="Payment currency">
            {(["USD", "INR"] as const).map(c => <button key={c} type="button" aria-pressed={currency === c} onClick={() => setCurrency(c)} className={`rounded-lg border px-4 py-2 text-sm ${currency === c ? "border-indigo-400 bg-indigo-500/20" : "border-white/15"}`}>{c}</button>)}
          </div>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <article className="rounded-2xl border border-white/10 bg-[#151924] p-6">
            <h3 className="text-xl font-bold">Free homepage check</h3><p className="my-4 text-3xl font-bold">$0</p>
            <p className="mb-6 text-sm text-slate-300">Observed homepage metadata, headings and sampled link responses.</p>
            <Link href="/audit" className="text-indigo-300 underline">Run a free check</Link>
          </article>
          {([{ plan: "Starter", slug: "starter", usd: "$9", inr: "₹999", detail: "Access to the existing Starter tools." }, { plan: "Pro", slug: "pro", usd: "$29", inr: "₹2,600", detail: "Access to existing Pro tools, including eligible branded PDF exports." }] as const).map(p =>
            <article className="rounded-2xl border border-white/10 bg-[#151924] p-6" key={p.slug}>
              <h3 className="text-xl font-bold">{p.plan} pass</h3><p className="my-4 text-3xl font-bold">{currency === "USD" ? p.usd : p.inr}</p>
              <p className="text-sm text-slate-300">One payment for 31 days of access.</p><p className="mb-6 mt-2 text-sm text-slate-400">{p.detail}</p>
              {status === "authenticated" ? <RazorpayCheckoutButton plan={p.plan} planSlug={p.slug} currency={currency} onClick={() => track("checkout_start", { planId: p.slug, billingCycle: "monthly" })}>Purchase {p.plan} pass</RazorpayCheckoutButton> : <Link href="/auth/signin?callbackUrl=%2Fpricing" className="text-indigo-300 underline">Sign in to purchase</Link>}
            </article>
          )}
        </div>
        <p className="mt-8 text-sm text-slate-400">Questions about access or payment? <a className="text-indigo-300 underline" href="mailto:support@rankypulse.com">Contact support</a>. Review the <Link className="text-indigo-300 underline" href="/terms">terms of service</Link> before purchase.</p>
      </section>
    </main>
  );
}
