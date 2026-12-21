"use client";
import {track} from "@/lib/analytics";
import {useState} from "react";
import {AgencySamplePreview} from "@/components/agency/AgencySamplePreview";
export default function Demo(){
 const [view,select]=useState("Audit history"),[brand,set]=useState("Northline Studio"),[fee,price]=useState("$450"),[days,time]=useState("7 business days");
 return <section id="demo" className="mx-auto max-w-5xl space-y-5 px-6 pt-8">
 <p className="text-sm font-semibold tracking-widest text-teal-300">INTERACTIVE AGENCY DEMO</p><h2 className="text-3xl font-bold">Try the client workflow</h2><p className="text-slate-300">Review two scans, set a proposal fee, then download a sample PDF in your colors. No signup needed.</p>
 <div className="flex flex-wrap gap-3">{["Audit history","Proposal","Brand a PDF"].map(t=><button key={t} aria-pressed={view===t} className={"rounded-full px-5 py-3 text-sm "+(view===t?"bg-indigo-600":"bg-slate-800")} onClick={()=>{select(t);track("agency_demo_step",{step:t})}}>{t}</button>)}</div>
 <div hidden={view!=="Audit history"} className="rounded-3xl border border-white/15 bg-slate-900 p-6">
 <h3 className="text-xl font-semibold">RankyPulse.com · Before and after</h3>
 <p className="mt-3 text-slate-300">Recorded homepage scans and a manual pricing review. The old grades are omitted because scoring rules changed.</p>
 <div className="my-5 grid gap-4 md:grid-cols-2">{[
 ["Before · Dec 18, 2026","Conflicting prices","Homepage offers of $19 and $49 differed from $9 and $29 on the pricing page.","Five of five sampled links returned HTTP 200. Mobile measurements were unavailable."],
 ["After · Dec 20, 2026","One published offer per plan","Pricing showed $9 Starter and $39 Agency Pro. The old homepage offers were removed.","Five of five sampled links returned HTTP 200. A mobile lab run recorded LCP of 5.4 s and CLS of 0.003."]
 ].map(([date,title,body,detail])=><article key={date} className="rounded-2xl bg-slate-950 p-5"><p className="text-sm text-teal-300">{date}</p><h4 className="my-3 text-xl font-bold">{title}</h4><p>{body}</p><p className="mt-4 text-sm text-slate-300">{detail}</p></article>)}</div>
 <p>Next step · Investigate mobile loading. Missing baseline data prevents a speed comparison.</p>
 <button className="mt-5 underline" onClick={()=>select("Proposal")}>Build a proposal from this finding →</button></div>
 <div hidden={view!=="Proposal"}><div className="grid gap-6 rounded-3xl bg-slate-900 p-5 md:grid-cols-[1fr_2fr]">
 <div className="space-y-4"><h3 className="text-xl font-bold">Edit the sample</h3>{[{label:"Agency",value:brand,change:set},{label:"Project fee",value:fee,change:price},{label:"Timeline",value:days,change:time}].map(f=><label className="block" key={f.label}>{f.label}<input maxLength={65} className="mt-2 block w-full rounded-lg border border-white/20 bg-slate-950 p-3" value={f.value} onChange={e=>f.change(e.target.value)}/></label>)}<p className="text-sm text-slate-400">Illustrative terms. Changes stay on this page.</p></div>
 <article className="rounded-xl border-t-8 border-teal-600 bg-white p-7 text-slate-900 break-words"><p className="text-sm font-bold text-teal-800">{brand} · SAMPLE PROPOSAL</p><h3 className="my-5 text-3xl font-bold">Mobile loading review</h3>
 <p>Prepared for RankyPulse.com</p><p className="my-5">A December 20 lab run took 5.4 seconds to show the largest visible element. We’ll identify the cause, prioritize the first screen and repeat the measurement.</p>
 <h4 className="font-bold">Deliverables</h4><p>Homepage performance trace, implementation notes and a follow-up report with comparable mobile tests.</p>
 <div className="my-5 grid grid-cols-2 gap-4 border-y border-slate-200 py-5"><p>Project fee<br/><strong>{fee}</strong></p><p>Delivery<br/><strong>{days}</strong></p></div>
 <p className="text-sm">Please confirm the scope, fee and timing before work begins.</p></article></div></div>
 <div hidden={view!=="Brand a PDF"} className="rounded-2xl bg-white text-slate-900"><AgencySamplePreview placement="sample"/></div>
 </section>
}