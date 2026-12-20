"use client";
import {useState} from "react";
import {extractAuditDomain,isValidExtractedDomain} from "@/lib/url-validation";
export function Hero(){
 const [error,set]=useState("");
 return <section className="mx-auto max-w-6xl px-5 py-12 sm:py-20">
 <div className="grid items-center gap-10 lg:grid-cols-[1.35fr_1fr]">
 <div><p className="text-sm font-semibold tracking-widest text-teal-300">FREE HOMEPAGE AUDIT</p>
 <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight sm:text-6xl">Find SEO issues on your homepage</h1>
 <p className="mt-5 max-w-xl text-lg text-slate-300">Check technical SEO, content, indexing signals and mobile performance. See the evidence behind every deduction.</p>
 <form className="mt-7 flex flex-col gap-2 rounded-2xl border border-white/20 bg-slate-900 p-2 sm:flex-row" onSubmit={e=>{e.preventDefault();const d=extractAuditDomain(String(new FormData(e.currentTarget).get("domain")||"").trim());if(!isValidExtractedDomain(d)){set("Enter a domain such as example.com");return}location.assign("/report/"+encodeURIComponent(d))}}>
 <input aria-label="Website domain" name="domain" required placeholder="yourwebsite.com" className="min-w-0 grow bg-transparent p-3 text-white"/>
 <button className="rounded-xl bg-indigo-600 p-3 font-semibold text-white">Run free SEO audit</button></form>
 {error&&<p role="alert">{error}</p>}<p className="mt-3 text-sm text-slate-400">No signup required · Homepage HTML and up to five internal links</p></div>
 <aside className="rounded-3xl border border-indigo-300/20 bg-gradient-to-br from-indigo-950 to-slate-950 p-7 text-white">
 <p className="text-sm text-indigo-200">SCAN COVERAGE</p><h2 className="my-4 text-2xl font-semibold">What gets checked?</h2>
 {["Link responses and metadata","Page title, description and main heading","Robots directives and canonical URL","Mobile loading and layout stability"].map((x,i)=><p className="flex gap-3 border-t border-white/15 py-3" key={x}><span className="text-teal-300">0{i+1}</span>{x}</p>)}
 <a className="mt-3 inline-block underline" href="/report/rankypulse.com">See our homepage audit →</a></aside>
 </div></section>
}