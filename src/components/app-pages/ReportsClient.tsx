"use client";
import {Advanced} from "./Advanced";
import {useState,useEffect} from "react";
import Agency from "./Agency";
import {Delivery} from "./Delivery";
import Link from "next/link";
type Project={domain:string;pagesCrawled:number;status:string};
export function ReportsClient(){
 const [projects,setProjects]=useState<Project[]|null>(null);
 const [failed,setFailed]=useState(false);
 const [domain,setDomain]=useState("");
 const [error,setError]=useState("");
 useEffect(()=>{
  fetch("/api/projects",{cache:"no-store"}).then(async r=>{
   if(!r.ok)throw Error();
   const d=await r.json();if(!Array.isArray(d.domains))throw Error();
   setProjects(d.domains);
  }).catch(()=>setFailed(true));
 },[]);
 function openReport(){
  try{
   const url=new URL(/^https?:\/\//i.test(domain.trim())?domain.trim():"https://"+domain.trim());
   if(!url.hostname.includes(".")||url.username||url.password||url.port)throw Error();
   window.location.assign("/report/"+encodeURIComponent(url.hostname));
  }catch{setError("Enter a public domain such as example.com.")}
 }
 const link="underline text-indigo-300";
 return <main className="max-w-4xl mx-auto text-slate-200 space-y-6">
 <h1 className="text-3xl font-bold">Reports</h1>
 <section className="rounded-2xl p-6 border border-white/10 bg-[#151b27] space-y-4">
 <h2 className="text-xl font-semibold">Create a homepage report</h2>
 <p>Check the homepage and up to five internal links. Review the evidence before sending it to a client.</p>
 <form onSubmit={e=>{e.preventDefault();openReport()}} className="flex flex-wrap gap-3">
 <input required aria-label="Website domain" className="min-w-0 grow rounded-lg bg-slate-950 p-3" placeholder="example.com" value={domain} onChange={e=>{setDomain(e.target.value);setError("")}}/>
 <button className="bg-indigo-600 rounded-lg px-5 py-3 text-white">Open report</button></form>
 {error&&<p role="alert">{error}</p>}
 <p>With Pro, choose Report branding on the completed report, then download or share the PDF. On desktop, attach the download to your client email.</p>
 <div className="flex flex-wrap gap-5"><Link className={link} href="/white-label-seo-audit-report-sample">Customize a sample PDF</Link><Link className={link} href="/pricing">View pricing</Link></div>
 </section>
 <Advanced key={domain} domain={domain}/><Agency domain={domain}/><Delivery domain={domain}/>
 <section className="space-y-4"><h2 className="text-xl font-semibold">Crawl projects {projects&&"("+projects.length+")"}</h2>
 {failed?<p role="alert">Projects could not be loaded. Reload to retry.</p>:!projects?<p>Loading projects…</p>:projects.length===0?<p>No crawl projects yet. You can run a homepage report above without creating one.</p>:projects.map(p=><div key={p.domain} className="border-b border-white/10 py-3 flex flex-wrap justify-between gap-3"><div className="break-all">{p.domain}<p className="text-sm text-slate-400">{p.pagesCrawled} pages crawled · {p.status}</p></div><Link className={link} href={"/report/"+encodeURIComponent(p.domain)}>Open homepage report</Link></div>)}
 <Link className={link} href="/app/audit">Manage full-site audits</Link></section></main>
}