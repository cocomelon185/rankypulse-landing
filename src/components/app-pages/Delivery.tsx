"use client";
import {useEffect,useState} from "react";
import {useAuditStore} from "@/lib/use-audit";
import {ReportBrandingModal} from "@/components/audit/v2/ReportBrandingModal";
type State={pro:boolean;links:{id:string;key:string;domain:string;expiry:number}[];schedule?:{domain:string;frequency:string;last?:string}};
async function request(body:object){
 const res=await fetch("/api/report-delivery",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
 const data=await res.json();
 if(!res.ok)throw Error(data.error||"Try again later.");
 return data;
}
export function Delivery({domain}:{domain:string}){
 const brand=useAuditStore(s=>s.brandingConfig);
 const [state,setState]=useState<State>();
 const [frequency,setFrequency]=useState("weekly");
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const [show,setShow]=useState(false);
 const [link,setLink]=useState<{key:string;password:string}>();
 useEffect(()=>{request({action:"list"}).then(setState).catch(()=>setMessage("Delivery settings unavailable. Reload to retry."))},[]);
 async function act(action:string,id?:string){
  setBusy(true);setMessage("Working…");
  try{
   const result=await request({action,id,frequency,domain:domain.trim().replace(/^https?:\/\//i,"").split("/")[0],agency:brand.agencyName,color:brand.primaryColor});
   if(action==="publish")setLink(result);
   if(action==="revoke"&&link?.key.endsWith("/"+id))setLink(undefined);
   setMessage(action==="publish"?"Private link ready. Save the password now.":action==="schedule"?"Schedule saved.":action==="cancel"?"Schedule cancelled.":action==="revoke"?"Link revoked.":"Email accepted. One copy per domain per UTC day.");
   setState(await request({action:"list"}));
  }catch(e){setMessage(e instanceof Error?e.message:"Please retry.")}
  finally{setBusy(false)}
 }
 const btn="rounded-lg bg-indigo-600 text-white px-4 py-2 disabled:opacity-50";
 return <section className="space-y-4 rounded-2xl border border-white/10 p-6 bg-[#151b27]">
 <h2 className="font-semibold text-xl">Private reports and delivery</h2><p className="text-sm text-slate-300">Monthly schedules capture a baseline now and compare findings on the first of each month, while Pro is active. One schedule per account. Saving replaces the previous schedule.</p>
 <p>PDFs go to your account email. Each delivery uses a fresh homepage scan.</p>
 {state&&!state.pro&&<><p>Pro includes private links and recurring emails. Try a free RankyPulse sample.</p><button disabled={busy} className={btn} onClick={()=>act("sample")}>Email me a sample PDF</button></>}
 {state?.pro&&<>
 <p>Enter the website above. Delivery uses your agency name and color. Use Export PDF on the report for a custom logo.</p>
 <div className="flex flex-wrap gap-3"><button className="underline" onClick={()=>setShow(true)}>Report branding</button>
 <button className={btn} disabled={busy||!domain.trim()} onClick={()=>act("publish")}>Create 7-day private link</button>
 <button className={btn} disabled={busy||!domain.trim()} onClick={()=>act("send")}>Email me a PDF</button></div>
 <p>One schedule per account. Saving replaces your current schedule. Delivery starts next Monday or next month on the 1st, after 10:00 UTC, while Pro is active.</p>
 <select className="bg-slate-900 p-2 mr-3" aria-label="Frequency" value={frequency} onChange={e=>setFrequency(e.target.value)}><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select>
 <button disabled={busy||!domain.trim()} className={btn} onClick={()=>act("schedule")}>Save schedule</button>
 </>}
 <p role="status">{message}</p>
 {link&&<div className="break-all p-4 bg-slate-950 rounded-lg"><p>Send the link and password separately. The password is displayed only here.</p><p>{location.origin}/client-report#{link.key}</p><p>Password <code>{link.password}</code></p></div>}
 {state?.schedule&&<p>{state.schedule.domain} · {state.schedule.frequency} {state.pro?"":"(paused)"} {state.schedule.last&&" · Last period sent "+state.schedule.last} <button disabled={busy} className="underline" onClick={()=>act("cancel")}>Cancel schedule</button></p>}
 {state?.links.map(x=><div className="break-all" key={x.id}>{x.domain} · expires {new Date(x.expiry).toLocaleString()} · <button className="underline" disabled={busy} onClick={()=>act("revoke",x.id)}>Revoke link</button><p>{location.origin}/client-report#{x.key}</p></div>)}
 {show&&<ReportBrandingModal onClose={()=>setShow(false)}/>}
 </section>
}