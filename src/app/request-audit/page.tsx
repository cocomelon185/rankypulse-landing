"use client";
import {useState,useEffect} from "react";
export default function RequestAudit(){
 const [name,set]=useState(""),[domain,change]=useState(""),[error,alert]=useState(""),[busy,wait]=useState(false);
 async function call(action:string,fields={}){
  const key=new URLSearchParams(location.search).get("key");
  const res=await fetch("/api/agency-tools",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,key,...fields})});
  const data=await res.json();if(!res.ok)throw Error(data.error);return data;
 }
 useEffect(()=>{change(new URLSearchParams(location.search).get("domain")||"");call("identify").then(x=>set(x.name)).catch(()=>alert("This form is unavailable."))},[]);
 return <main className="max-w-lg mx-auto my-16 bg-white text-slate-900 rounded-2xl p-8 space-y-5">
 <h1 className="font-bold text-3xl">Free homepage audit</h1>
 {name?<form className="space-y-5" onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);wait(true);alert("");
 try{const d=await call("lead",{name,domain,email:f.get("email"),consent:f.has("consent")});location.assign("/report/"+encodeURIComponent(d.domain))}
 catch(e){alert(e instanceof Error?e.message:"Please retry");wait(false)}}}>
 <p>Requested through {name}. Review your homepage and up to five internal links.</p>
 <label className="block">Website<input className="block w-full border rounded p-3" required value={domain} onChange={e=>change(e.target.value)}/></label>
 <label className="block">Email<input className="block w-full border rounded p-3" type="email" name="email" required/></label>
 <label className="block"><input type="checkbox" name="consent" required/> I agree to share my website and email with {name} for follow-up about this audit. RankyPulse stores the inquiry for the agency.</label>
 <button disabled={busy} className="rounded-lg p-3 bg-indigo-600 text-white">View my audit</button>
 </form>:!error&&<p>Checking form…</p>}
 {error&&<p role="alert">{error}</p>}<a className="underline" href="/">Audit without sharing contact details</a></main>
}