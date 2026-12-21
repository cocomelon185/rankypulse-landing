"use client";
import {useSession} from "next-auth/react";
import {useEffect,useState} from "react";
import {track} from "@/lib/analytics";

function request(data:object){
  return fetch("/api/first-report",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
}
export default function FirstReport(){
 const {status,data}=useSession();
 const [saved,setSaved]=useState(""),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const [color,change]=useState("#1856af"),[agency,name]=useState(""),[domain,site]=useState("");
 useEffect(()=>{
   let live=true;
   setReady(false);setSaved("");setMessage("");
   if(status==="authenticated")request({action:"status"}).then(async r=>{
     if(!r.ok)throw Error();
     const j=await r.json();if(live){setSaved(j.domain||"");setReady(true)}
   }).catch(()=>{if(live)setMessage("Could not load your account. Please refresh.")});
   return ()=>{live=false};
 },[status,data?.user?.id]);
 const action="inline-block rounded-xl bg-teal-300 px-5 py-3 font-bold text-slate-950 disabled:opacity-60";
 async function run(){
   setMessage("");setBusy(true);
   try{
     const host=domain.trim().replace(/^https?:\/\//i,"").replace(/\/$/,"").toLowerCase();
     const r=await request(saved?{action:"download"}:{action:"create",agency,color,domain:host});
     if(!r.ok){
       if(r.status===409){const res=await request({action:"status"});if(res.ok)setSaved((await res.json()).domain||"")}
       setMessage((await r.json()).error);track("first_report_failure",{code:r.status});return;
     }
     if(!r.headers.get("content-type")?.includes("application/pdf")) throw Error();
     const url=URL.createObjectURL(await r.blob());
     const a=document.createElement("a");a.href=url;a.download="homepage-audit.pdf";document.body.append(a);a.click();a.remove();
     setTimeout(()=>URL.revokeObjectURL(url),60000);
     setSaved(saved||host);setMessage("Your PDF is ready. You can download it again here.");
     track(saved?"first_report_redownload":"first_report_created");
   }catch{setMessage("Connection interrupted. Refresh to check your saved report.")}finally{setBusy(false)}
 }
 return <main className="min-h-screen bg-slate-950 px-5 py-16 text-white"><div className="mx-auto max-w-3xl space-y-6">
 <a href="/" className="text-teal-300">← RankyPulse</a>
 <h1 className="text-4xl font-bold">Your first branded SEO report is free</h1>
 <p className="text-slate-300">One public homepage and up to five sampled links, with evidence and suggested fixes. One PDF per account, no card required. We save the report privately for repeat downloads.</p>
 <div className="rounded-3xl border border-white/15 bg-slate-900 p-7">
 {status==="unauthenticated"?<div className="space-y-5"><p>Sign in to choose a website, add your agency name and pick a color.</p><a className={action} href="/auth/signin?callbackUrl=%2Ffree-branded-report" onClick={()=>track("first_report_signin")}>Sign in to create my report</a> <a className="ml-2 inline-block underline" href="/auth/signup?callbackUrl=%2Ffree-branded-report">Create account</a></div>:!ready?(!message&&"Checking account…"):
 <form className="space-y-5" onSubmit={e=>{e.preventDefault();if(!busy)void run()}}>
 {saved?<p className="break-words">Saved homepage report · <strong>{saved}</strong></p>:<>
 <label className="block">Public domain<input required value={domain} onChange={e=>site(e.target.value)} placeholder="example.com" maxLength={262} className="mt-2 block w-full rounded-lg bg-white p-3 text-slate-950"/></label>
 <label className="block">Agency name<input required value={agency} onChange={e=>name(e.target.value)} maxLength={60} className="mt-2 block w-full rounded-lg bg-white p-3 text-slate-950"/></label>
 <label className="flex items-center gap-3">Report color<input type="color" value={color} onChange={e=>change(e.target.value)}/></label>
 <div className="rounded-xl border-t-8 bg-white p-5 text-slate-900" style={{borderColor:color}}><strong className="break-words">{agency||"Your agency"}</strong><p className="break-words">Homepage audit · {domain||"Your website"}</p></div>
 <p className="text-sm text-slate-300">Check your spelling before generating. The saved free report cannot be changed. A failed scan does not use your credit.</p></>}
 <button className={action} disabled={busy}>{busy?"Preparing PDF…":saved?"Download saved PDF":"Create my free PDF"}</button></form>}
 <p role="status" className="mt-3">{message}</p></div>
 <a className="block text-teal-300 underline" href="/white-label-seo-audit-report-sample">Preview a historical sample without signing in</a>
 <div className="rounded-xl border border-indigo-500 p-5"><h2 className="text-xl font-bold">Working with more clients?</h2><p className="my-3">Agency Pro adds more branded reports, proposals and scheduled delivery. $39 once for 30 days. No automatic renewal.</p><a className="underline" href="/pricing#pro" onClick={()=>track("agency_pro_click",{placement:"first_report"})}>See Agency Pro →</a></div>
 </div></main>
}
