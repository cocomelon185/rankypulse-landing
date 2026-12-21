"use client";

import Link from "next/link";
import { Download, ArrowRight, CheckCircle2 } from "lucide-react";
import { track } from "@/lib/analytics";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";

export function AgencyPilot({ placement = "homepage" }: { placement?: "homepage" | "pricing" | "agency" | "freelancer" }) {
  const [error, setError] = useState(false);
  const { status } = useSession();
  const [available,setAvailable] = useState<boolean|null>(null);
  const [subscription,setSubscription] = useState("none");
  const [busy,setBusy] = useState(false);
  const [contact,setContact] = useState("");
  const [answer,setAnswer]=useState("");
  const [expanded,expand]=useState(false);
  async function feedback(reason:string){
    setAnswer("Saving…");
    try{
      const r=await fetch("/api/agency-feedback",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({reason})});
      if(!r.ok)throw Error();
      setAnswer("Thank you for the feedback.");track("agency_checkout_feedback",{reason,placement});
    }catch{setAnswer("");expand(true);setBillingMessage("Could not save feedback. Please retry.")}
  }
  const [billingMessage,setBillingMessage] = useState("");
  useEffect(() => {
    let active=true;
    fetch("/api/agency-pilot",{cache:"no-store"}).then(r=>r.json()).then(d=>{if(active)setAvailable(d.available===true)}).catch(()=>{if(active)setAvailable(false)});
    if(status==="authenticated") fetch("/api/agency-pilot",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"status"})}).then(r=>r.json()).then(d=>{if(active&&d.status)setSubscription(d.status)}).catch(()=>{});
    return ()=>{active=false};
  },[status]);
  async function billing(action:"start") {
    track("agency_checkout_attempt",{placement});setBusy(true);setBillingMessage("");
    try {
      const response=await fetch("/api/agency-pilot",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,contact})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error);
      if(action==="start"&&data.url) {track("agency_checkout_open",{placement});window.location.assign(data.url);return;}
      if(data.status)setSubscription(data.status);
    } catch(e) {track("agency_checkout_error",{placement});setBillingMessage(e instanceof Error ? e.message : "Checkout unavailable");}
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
            {["Branded homepage PDFs and seven-day password links you can revoke", "Side-by-side homepage scans and saved comparisons", "Editable proposals with pricing and PDF download", "One weekly or monthly report schedule to your account email", "Embeddable inquiry form with a RankyPulse consent page and up to 100 stored inquiries"].map((item) => (
              <li key={item} className="flex gap-2"><CheckCircle2 size={18} className="shrink-0 text-emerald-400" />{item}</li>
            ))}
          </ul>
          <button type="button" onClick={download} className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 font-semibold text-white hover:bg-indigo-400"><Download size={18} /> Download sample PDF</button>
          <p className="mt-2 text-xs text-slate-400">Historical RankyPulse observations, illustrative branding, no signup.</p><Link href="/white-label-seo-audit-report-sample" className="mt-3 inline-block text-sm font-medium text-indigo-200 underline underline-offset-4">Customize the sample with your agency name and color</Link>
          {error && <p role="alert" className="mt-2 text-sm text-red-300">Download failed. Try again or contact support@rankypulse.com.</p>}
        </div>
        <div className="flex flex-col justify-center rounded-2xl border border-white/10 bg-[#0e1220] p-6">
          <p className="text-sm font-semibold text-indigo-300">Agency Pro</p>
          <p className="mt-3 text-4xl font-bold">$39 <span className="text-base font-normal text-slate-400">/ 30 days</span></p>
          <p className="mt-3 text-sm text-slate-300">Crawl up to 1,000 reachable pages per run. Proposals, comparisons and scheduled PDFs use the homepage scan.</p>
          {available===null ? <p role="status">Checking checkout availability…</p> : available ? <>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">One payment of USD 39 for 30 days. No automatic renewal. Paid access begins after payment confirmation.</p>
            {status!=="authenticated" ? <Link onClick={()=>track("agency_signin_click",{placement})} href="/auth/signin?callbackUrl=%2Fpricing%23pro" className="mt-6 rounded-xl bg-indigo-500 px-4 py-3 text-center font-semibold">Sign in for Agency Pro</Link> : subscription==="none" || subscription==="pilot_created" ? <>{subscription==="none" && <label className="mt-4 text-sm text-slate-200">Phone number with country code<input type="tel" autoComplete="tel" value={contact} onChange={e=>setContact(e.target.value)} placeholder="+1 555 123 4567" className="mt-2 w-full rounded-lg border border-white/20 bg-slate-900 px-3 py-2 text-white" /><span className="mt-2 block text-xs text-slate-400">Your account email and phone are shared with Razorpay to create the USD payment link, not for marketing.</span></label>}<button type="button" disabled={busy || (subscription==="none" && !/^\+[1-9]\d{6,14}$/.test(contact.trim().replace(/[\s()-]/g,"")))} onClick={()=>void billing("start")} className="mt-4 rounded-xl bg-indigo-500 px-4 py-3 font-semibold disabled:opacity-50">{busy?"Opening checkout…":subscription==="pilot_created"?"Resume checkout":"Buy 30-day access"}</button></> : <p className="mt-4 text-sm">Pilot status: {subscription.replaceAll("_"," ")}</p>}
          </> : <><p className="mt-3 text-sm leading-relaxed text-slate-300">USD 39 for 30 days, no automatic renewal. Checkout could not be confirmed. Refresh or request assistance.</p>
            <a onClick={() => track("agency_pilot_interest_click", { placement })} href="mailto:support@rankypulse.com?subject=RankyPulse%20Agency%20Pro%20pilot&body=Hello%20RankyPulse%2C%0A%0AI%20would%20like%20to%20try%20the%20agency%20reporting%20pilot.%0A%0AAgency%20name%3A%20%0AWebsite%20(optional)%3A%20%0AApproximate%20monthly%20client%20audits%3A%20%0AWhat%20I%20need%20from%20my%20reports%3A%20%0A%0AThank%20you." className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-400/50 px-4 py-3 font-semibold text-indigo-200 hover:bg-indigo-500/10">Request pilot access <ArrowRight size={16} /></a>{status==="unauthenticated" && <Link href="/auth/signup?callbackUrl=%2Fpricing" onClick={() => track("agency_account_signup_click",{placement})} className="mt-4 text-center text-sm text-indigo-200 underline underline-offset-4">Create a free account</Link>}</>}
          {status==="authenticated" && (subscription==="none"||subscription==="pilot_created") && <div className="mt-5 text-sm text-slate-200">
            {answer ? <span role="status">{answer}</span> : <><button type="button" aria-expanded={expanded} className="underline" onClick={()=>{expand(!expanded);if(!expanded)track("agency_pause_click",{placement})}}>Not ready to buy? Tell us why</button>
            {expanded && <div className="mt-3 flex flex-wrap gap-2">{[["price","Price"],["payment","Payment issue"],["features","Missing feature"],["later","Just exploring"],["other","Other"]].map(([code,label])=><button className="rounded-lg border border-white/30 p-2 hover:bg-slate-700" type="button" key={code} onClick={()=>void feedback(code)}>{label}</button>)}<p>Optional. We save one answer per account. No payment details.</p></div>}</>}
          </div>}
          {billingMessage && <p role="status" className="mt-3 text-sm text-slate-200">{billingMessage}</p>}
          <Link href="/audit" className="mt-4 text-center text-sm text-slate-300 underline underline-offset-4">Try a free homepage check</Link>
        </div>
      </div>
    </section>
  );
}
