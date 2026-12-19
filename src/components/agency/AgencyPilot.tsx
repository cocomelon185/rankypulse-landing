"use client";

import Link from "next/link";
import { Download, ArrowRight, CheckCircle2 } from "lucide-react";
import { track } from "@/lib/analytics";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";

export function AgencyPilot({ placement = "homepage" }: { placement?: "homepage" | "pricing" | "agency" | "freelancer" }) {
  const [error, setError] = useState(false);
  const { status } = useSession();
  const [available,setAvailable] = useState(false);
  const [subscription,setSubscription] = useState("none");
  const [busy,setBusy] = useState(false);
  const [billingMessage,setBillingMessage] = useState("");
  useEffect(() => {
    let active=true;
    fetch("/api/agency-subscription",{cache:"no-store"}).then(r=>r.json()).then(d=>{if(active)setAvailable(d.available===true)}).catch(()=>{});
    if(status==="authenticated") fetch("/api/agency-subscription",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"status"})}).then(r=>r.json()).then(d=>{if(active&&d.status)setSubscription(d.status)}).catch(()=>{});
    return ()=>{active=false};
  },[status]);
  async function billing(action:"start"|"cancel") {
    setBusy(true);setBillingMessage("");
    try {
      const response=await fetch("/api/agency-subscription",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error);
      if(action==="start"&&data.url) {track("agency_checkout_open",{placement});window.location.assign(data.url);return;}
      if(data.status){setSubscription(data.status);setBillingMessage("Cancellation requested. Paid access remains until the end of the paid period.");}
    } catch(e) {setBillingMessage(e instanceof Error ? e.message : "Checkout unavailable");}
    finally {setBusy(false);}
  }
  async function download() {
    try {
      setError(false);
      const { createAgencySample } = await import("@/lib/agency-sample");
      createAgencySample().save("rankypulse-agency-sample.pdf");
      track("agency_sample_download", { placement });
    } catch {
      setError(true);
    }
  }
  return (
    <section aria-labelledby="agency-pilot-title" className="mx-auto max-w-5xl px-6 py-16">
      <div className="grid gap-8 rounded-3xl border border-indigo-400/25 bg-[#151924] p-8 text-white md:grid-cols-[1.25fr_1fr] md:p-12">
        <div>
          <p className="mb-3 text-sm font-semibold text-indigo-300">For SEO agencies and freelancers</p>
          <h2 id="agency-pilot-title" className="text-3xl font-bold tracking-tight md:text-4xl">Turn website findings into a client-ready report.</h2>
          <p className="mt-4 max-w-lg text-slate-300">Show the evidence, explain the priorities and give prospects a practical improvement plan in your agency's branding.</p>
          <ul className="my-7 space-y-3 text-sm text-slate-200">
            {["Observed website findings and scan coverage", "Clear recommendations and next steps", "Agency logo, colors and contact details"].map((item) => (
              <li key={item} className="flex gap-2"><CheckCircle2 size={18} className="shrink-0 text-emerald-400" />{item}</li>
            ))}
          </ul>
          <button type="button" onClick={download} className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 font-semibold text-white hover:bg-indigo-400"><Download size={18} /> Download sample PDF</button>
          <p className="mt-2 text-xs text-slate-400">Historical RankyPulse observations, illustrative branding, no signup.</p><Link href="/white-label-seo-audit-report-sample" className="mt-3 inline-block text-sm font-medium text-indigo-200 underline underline-offset-4">Customize the sample with your agency name and color</Link>
          {error && <p role="alert" className="mt-2 text-sm text-red-300">Download failed. Try again or contact support@rankypulse.com.</p>}
        </div>
        <div className="flex flex-col justify-center rounded-2xl border border-white/10 bg-[#0e1220] p-6">
          <p className="text-sm font-semibold text-indigo-300">Agency Pro pilot</p>
          <p className="mt-3 text-4xl font-bold">$39 <span className="text-base font-normal text-slate-400">/ month{available ? "" : " planned"}</span></p>
          {available ? <>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">USD 39 per month, up to 12 monthly charges. Cancel future renewals. Paid access begins after payment confirmation.</p>
            {status!=="authenticated" ? <Link href="/auth/signin?callbackUrl=%2Fpricing" className="mt-6 rounded-xl bg-indigo-500 px-4 py-3 text-center font-semibold">Sign in to subscribe</Link> : subscription==="none" || subscription==="created" ? <button type="button" disabled={busy} onClick={()=>void billing("start")} className="mt-6 rounded-xl bg-indigo-500 px-4 py-3 font-semibold disabled:opacity-50">{busy?"Opening checkout…":"Subscribe with Razorpay"}</button> : <p className="mt-4 text-sm">Subscription status: {subscription.replaceAll("_"," ")}</p>}
          </> : <><p className="mt-3 text-sm leading-relaxed text-slate-300">Request access to our paid reporting pilot. No subscription or payment begins when you get in touch.</p>
            <a onClick={() => track("agency_pilot_interest_click", { placement })} href="mailto:support@rankypulse.com?subject=RankyPulse%20Agency%20Pro%20pilot&body=Hello%20RankyPulse%2C%0A%0AI%20would%20like%20to%20try%20the%20agency%20reporting%20pilot.%0A%0AAgency%20name%3A%20%0AWebsite%20(optional)%3A%20%0AApproximate%20monthly%20client%20audits%3A%20%0AWhat%20I%20need%20from%20my%20reports%3A%20%0A%0AThank%20you." className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-400/50 px-4 py-3 font-semibold text-indigo-200 hover:bg-indigo-500/10">Request pilot access <ArrowRight size={16} /></a>{status==="unauthenticated" && <Link href="/auth/signup?callbackUrl=%2Fpricing" onClick={() => track("agency_account_signup_click",{placement})} className="mt-4 text-center text-sm text-indigo-200 underline underline-offset-4">Create a free account</Link>}</>}
          {status==="authenticated" && ["paid","created"].includes(subscription) && <button type="button" disabled={busy} onClick={()=>{if(window.confirm("Cancel future subscription renewals?"))void billing("cancel")}} className="mt-4 text-sm underline">Cancel future renewals</button>}
          {billingMessage && <p role="status" className="mt-3 text-sm text-slate-200">{billingMessage}</p>}
          <Link href="/audit" className="mt-4 text-center text-sm text-slate-300 underline underline-offset-4">Try a free homepage check</Link>
        </div>
      </div>
    </section>
  );
}
