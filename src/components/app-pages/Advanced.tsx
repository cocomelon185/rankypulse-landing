"use client";
import {useState} from "react";
import {signals,gaps,type Signals} from "@/lib/advanced";
type Graph={pages:number;enriched:number;date:string;issues:string[];orphans:string[];duplicates:string[];opportunities:string[]};
const box="rounded-lg bg-slate-950 p-3 w-full border border-white/15";
const btn="bg-indigo-600 rounded-lg px-4 py-3 text-white disabled:opacity-60";
function List({title,values,empty}:{title:string;values:string[];empty:string}){
 return <details className="rounded-xl border border-white/15 p-4"><summary className="cursor-pointer font-semibold">{title} · {values.length}</summary>
 {values.length?<ul className="list-disc pl-5 mt-3 space-y-2 break-words">{values.map((v,i)=><li key={i}>{v}</li>)}</ul>:<p>{empty}</p>}</details>
}
export function Advanced({domain}:{domain:string}){
 const [rival,compare]=useState(""),[inventory,update]=useState(""),[error,alert]=useState(""),[busy,wait]=useState(false);
 const [resultSite,siteName]=useState("");
 const [data,show]=useState<{name:string;source:Signals;other?:Signals;partial:boolean}>(),[dom,render]=useState<Signals>(),[graph,setGraph]=useState<Graph>();
 async function run(site:boolean){
  alert("");wait(true);
  try{
   const clean=(s:string)=>s.trim().toLowerCase().replace(/^https?:\/\//,"").split("/")[0].replace(/^www\./,"");
   const d=clean(domain);if(!d.includes("."))throw Error("Enter your website in the report field above.");
   if(site){
    setGraph(undefined);
    const r=await fetch("/api/agency-tools",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"graph",domain:d,inventory})});
    const result=await r.json();if(!r.ok)throw Error(result.error);setGraph(result);siteName(d);
   }else{
    show(undefined);render(undefined);
    const get=async(name:string)=>{
     const r=await fetch("/api/crawl?domain="+encodeURIComponent(name));const a=await r.json();
     if(!r.ok||!a.advanced)throw Error("No scan for "+name+". Retry in a minute.");return a;
    };
    const [s,t]=await Promise.all([get(d),rival.trim()?get(clean(rival)):null]);
    show({name:d+(t?" vs "+t.domain:""),source:s.advanced,other:t?.advanced,partial:!s.evidence.htmlComplete||Boolean(t&&!t.evidence.htmlComplete)});
   }
  }catch(e){alert(e instanceof Error?e.message:"Could not load analysis")}finally{wait(false)}
 }
 return <details className="bg-[#151b27] rounded-2xl p-6 border border-white/10">
 <summary className="text-xl font-semibold cursor-pointer">Advanced audit & AI readiness</summary>
 <div className="space-y-4 mt-5">
 <p>Use the website above. Add a competitor to compare homepage headings and prominent terms.</p>
 <input className={box} placeholder="Competitor domain (optional)" aria-label="Advanced comparison domain" value={rival} onChange={e=>{show(undefined);compare(e.target.value)}}/>
 <button className={btn} disabled={busy} onClick={()=>run(false)}>Analyze homepage</button>
 {data&&<>
 <h3 className="font-bold">{data.name}</h3>
 {data.partial&&<p>Partial HTML. Missing elements or content gaps may be artifacts of truncation.</p>}
 <p>{data.source.words} words in extracted content · {data.source.images} images · JSON-LD types {data.source.types.join(", ")||"unknown"}</p>
 <List title="AI readiness suggestions" values={data.source.readiness} empty="No flags from these heuristics. Citation visibility is unknown."/>
 <a className="block underline" href="/app/integrations">Measure AI referral sessions and search traffic</a>
 <List title="JSON-LD syntax and common fields" values={data.source.schema} empty="No basic flags. Rich result eligibility requires separate testing."/>
 <List title="Image recommendations (first 20)" values={data.source.imageChecks} empty="No HTML image flags. File compression was not measured."/>
 <List title="JavaScript-rendered checks · Lighthouse" values={data.source.rendered} empty="Rendered lab data unavailable. Compare a browser DOM below."/>
 <label className="block">Compare a rendered DOM snapshot (.html or .txt)
 <input type="file" accept=".html,.txt" className={box} onChange={async e=>{const f=e.target.files?.[0];render(undefined);if(!f)return;if(f.size>2000000){alert("Choose a snapshot under 2 MB");return}render(signals(await f.text()))}}/></label>
 <p className="text-sm text-slate-400">After the page loads in Chrome, copy the html element’s outerHTML from Elements into a text file. The comparison stays in this tab. Scripts are never executed here.</p>
 {dom&&<><p>Source → rendered · {data.source.words} → {dom.words} words · {data.source.images} → {dom.images} images</p>
 <List title="Headings added after rendering" values={dom.headings.filter(x=>!data.source.headings.includes(x))} empty="No added headings detected."/>
 <List title="Headings absent after rendering" values={data.source.headings.filter(x=>!dom.headings.includes(x))} empty="No missing headings detected."/></>}
 {data.other&&<List title="Possible content gaps · competitor headings and unmatched terms" values={gaps(data.source,data.other)} empty="No gaps detected in this sample."/>}
 </>}
 <hr className="border-white/15"/><h3 className="font-bold">Latest completed site crawl</h3>
 <p>Paste a sitemap or one URL per line to include pages outside the crawl. Pages without observed incoming links need confirmation against a full inventory.</p>
 <textarea maxLength={200000} className={box} placeholder="Optional sitemap XML or URL list" aria-label="Site inventory" value={inventory} onChange={e=>{setGraph(undefined);update(e.target.value)}}/>
 <button disabled={busy} className={btn} onClick={()=>run(true)}>Analyze crawl</button> <a className="underline" href="/app/audit">Start a new crawl</a>
 {busy&&<p role="status">Analyzing…</p>}{error&&<p role="alert">{error}</p>}
 {graph&&<>
 <p>{resultSite} · {new Date(graph.date).toLocaleString()} · {graph.pages} pages with metadata · {graph.enriched} with advanced analysis. Re-crawl older projects for new checks.</p>
 <List title="Possible orphans" values={graph.orphans} empty="No candidates in the supplied coverage."/>
 <List title="Exact duplicate content" values={graph.duplicates} empty="No matching text fingerprints in analyzed pages."/>
 <List title="Internal links to consider" values={graph.opportunities} empty="No new matches across prominent terms."/>
 <List title="Short pages, redirects, structured data and images" values={graph.issues} empty="No flags in analyzed pages."/>
 <p className="text-sm text-slate-400">Short means below 200 words. Review intent before expanding. Up to 200 findings, 150 candidates and 60 suggestions shown.</p>
 </>}
 </div></details>
}