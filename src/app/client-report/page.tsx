"use client";
import {useState} from "react";
export default function ClientReport(){
 const [status,setStatus]=useState("");
 const [busy,setBusy]=useState(false);
 return <main className="min-h-screen bg-slate-950 text-white px-6 pt-24"><form className="mx-auto max-w-md space-y-5 bg-slate-900 p-8 rounded-2xl" onSubmit={async e=>{
 e.preventDefault();
 const form=e.currentTarget;
 const password=new FormData(form).get("password");
 setBusy(true);setStatus("Opening…");
 try{
 const r=await fetch("/api/report-delivery",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"open",key:location.hash.slice(1),password})});
 if(!r.ok||!r.headers.get("content-type")?.includes("application/pdf"))throw Error();
 const a=document.createElement("a");a.href=URL.createObjectURL(await r.blob());a.download="homepage-audit.pdf";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);form.reset();setStatus("PDF download started.");
 }catch{setStatus("Check the password or ask the sender for a new link.")}
 finally{setBusy(false)}
 }}>
 <h1 className="text-2xl font-semibold">Private SEO report</h1>
 <label className="block">Report password<input className="block w-full rounded-lg bg-slate-950 p-3 mt-2" type="password" name="password" required autoComplete="off"/></label>
 <button disabled={busy} className="rounded-lg bg-indigo-600 px-4 py-3">Download PDF</button>
 <p role="status">{status}</p></form></main>
}