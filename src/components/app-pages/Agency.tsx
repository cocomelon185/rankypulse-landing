"use client";
import {grade,ledger} from "@/lib/checklist";
import type {HomepageAuditEvidence} from "@/lib/audit-data";
import {useState,useEffect} from "react";
type Scan={date:string;domain:string;score:number;e:HomepageAuditEvidence;issues:{id:string;title:string;priority:string;description:string;howToFix:string[]}[]};
type Panel={pro:boolean;key?:string;name?:string;leads:{email:string;domain:string;created:string;id:string}[]};
async function api(action:string,fields={}){
 const r=await fetch("/api/agency-tools",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,...fields})});
 const data=await r.json();if(!r.ok)throw Error(data.error);return data;
}
const input="bg-slate-950 text-white rounded-lg p-3 min-w-0 w-full border border-white/15";
const btn="rounded-lg bg-indigo-600 text-white px-4 py-2 disabled:opacity-50";
function summary(s:Scan){return [s.domain,new Date(s.date).toLocaleString(),grade(s.e),s.e.title||"Missing",s.e.metaDescription||"Missing",s.e.h1Count,s.e.canonical||"Missing",s.e.robots||"None seen",s.e.performanceScore??"Unavailable",s.e.links.length]}
export default function Agency({domain}:{domain:string}){
 const [panel,set]=useState<Panel>(),[busy,wait]=useState(false),[error,alert]=useState("");
 const [rival,compare]=useState(""),[name,brand]=useState(""),[fee,price]=useState(""),[time,term]=useState("");
 const [history,save]=useState<Scan[]>([]),[other,pick]=useState<Scan>(),[proposal,edit]=useState("");
 async function refresh(){const data=await api("dashboard");set(data);if(data.name)brand(data.name)}
 useEffect(()=>{refresh().catch(()=>alert("Could not load agency tools. Reload to retry."))},[]);
 async function run(fn:()=>Promise<void>){wait(true);alert("");try{await fn()}catch(e){alert(e instanceof Error?e.message:"Try again")}finally{wait(false)}}
 const s=history[0],past=s&&other&&s.domain===other.domain;
 async function scan(fresh:boolean){
  pick(undefined);save([]);edit("");
  if(fresh)await api("scan",{domain});
  const data=await api("history",{domain});save(data.history);
  if(!data.history.length)throw Error("Run a scan to start this domain’s history.");
  pick(data.history[1]);
  if(fresh&&rival.trim())pick(await api("scan",{domain:rival}));
 }
 const gaps=(a:Scan,b:Scan)=>a.issues.filter(i=>!b.issues.some(j=>i.id===j.id)).map(i=>i.title).join(", ")||"None";
 const rows=["Website","Scanned","Checklist","Title","Description","H1 count","Canonical","Robots meta","Mobile lab / 100","Links sampled"];
 const widget="https://rankypulse.com/request-audit?key="+panel?.key;
 return <section className="bg-[#151b27] rounded-2xl p-6 space-y-4 border border-white/10">
 <h2 className="text-xl font-semibold">Agency tools · Pro</h2>
 <p>Compare homepages, track changes, draft proposals and capture inquiries.</p>
 {panel?.pro&&<fieldset disabled={busy} className="space-y-4 min-w-0">
 <label>Agency name<input className={input} value={name} onChange={e=>brand(e.target.value)} maxLength={70}/></label>
 <p>Use the website field above for your client. A fresh scan saves a private snapshot for each site.</p>
 <input className={input} aria-label="Competitor domain" placeholder="Competitor domain (optional)" value={rival} onChange={e=>compare(e.target.value)}/>
 <div className="flex flex-wrap gap-4"><button className={btn} onClick={()=>run(()=>scan(true))}>Scan and compare</button><button onClick={()=>run(()=>scan(false))}>Load history</button></div>
 {s&&<>
 <select aria-label="Comparison baseline" className={input} value={other?.date||""} onChange={e=>pick(history.slice(1).find(x=>x.date===e.target.value))}>
 <option value="">Latest scan only</option>{other&&!past&&<option value={other.date}>{other.domain}</option>}{history.slice(1).map(x=><option key={x.date} value={x.date}>Compare with {new Date(x.date).toLocaleString()}</option>)}</select>
 <table className="w-full table-fixed text-sm break-words"><tbody>{rows.map((l,i)=><tr key={l} className="border-b border-white/10"><th className="py-2 text-left">{l}</th><td>{summary(s)[i]}</td>{other&&<td>{summary(other)[i]}</td>}</tr>)}</tbody></table>
 {other&&<><p>{past?"Score change":"Score difference"} {s.e.breakdown?.complete&&other.e.breakdown?.complete?(s.score-other.score)+" points":"unavailable for partial or legacy scans"}. Lab availability and sampled links can change the score.</p>
 <p>{past?"New findings":"Only on client homepage"} — {gaps(s,other)}</p><p>{past?"No longer detected":"Only on competitor homepage"} — {gaps(other,s)}</p></>}
 {s.issues.map(i=><details key={i.id}><summary className="cursor-pointer">{i.priority} · {i.title}</summary><p>{i.description}</p><ol className="list-decimal pl-6">{i.howToFix.map(t=><li key={t}>{t}</li>)}</ol></details>)}
 <h3 className="text-lg font-semibold">Client proposal</h3>
 <input className={input} placeholder="Fee and currency" aria-label="Fee" value={fee} onChange={e=>price(e.target.value)}/>
 <input className={input} placeholder="Delivery timeline" aria-label="Timeline" value={time} onChange={e=>term(e.target.value)}/>
 <button className={btn} onClick={()=>edit([name||"SEO services","Homepage proposal for "+s.domain,new Date(s.date).toLocaleDateString(),"Homepage checklist • "+s.e.links.length+" links sampled.",...ledger(s.e),other?"Compared with "+other.domain+" ("+other.date+"). Findings unique to this scan — "+gaps(s,other):"","Proposed work",...s.issues.slice(0,5).map((i,n)=>(n+1)+". "+i.title+"\n"+i.description+"\n"+i.howToFix.join(" ")),"Verify changes with a fresh homepage audit and provide a before-and-after comparison. Rankings are not guaranteed.","Timeline • "+(time||"To agree"),"Fee • "+(fee||"To agree"),"Please confirm scope and pricing before work begins."].join("\n\n"))}>Generate editable proposal</button>
 {proposal&&<><textarea className={input} aria-label="Proposal" rows={12} value={proposal} onChange={e=>edit(e.target.value)}/><button className={btn} onClick={()=>run(async()=>{const {jsPDF}=await import("jspdf");const pdf=new jsPDF();pdf.setFontSize(12);let y=20;for(const line of pdf.splitTextToSize(proposal,170)){if(y>275){pdf.addPage();y=20}pdf.text(line,20,y);y+=6}pdf.save(s.domain+"-proposal.pdf")})}>Download proposal PDF</button></>}
 </>}
 </fieldset>}
 {panel&&(panel.pro||panel.key||panel.leads.length>0)&&<fieldset disabled={busy} className="space-y-3 min-w-0"><h3 className="text-lg font-semibold">Lead widget</h3>
 {panel.key?<><p>Paste this HTML into your website. Visitors confirm contact consent on a separate page for {panel.name}.</p>
 <textarea readOnly aria-label="Widget HTML" className={input} rows={4} value={'<form action="https://rankypulse.com/request-audit" target="_blank" rel="noopener"><input type="hidden" name="key" value="'+panel.key+'"><input name="domain" placeholder="example.com" aria-label="Website" required><button>Get a free SEO audit</button></form>'}/>
 <a className="underline mr-4" href={widget} target="_blank" rel="noopener">Preview form</a><button onClick={()=>run(async()=>{await api("disable");await refresh()})}>Disable widget</button></>:panel.pro&&<button className={btn} onClick={()=>run(async()=>{await api("enable",{name});await refresh()})}>Create widget with agency name</button>}
 <p>Inquiries · {panel.leads.length}/100 · Self-reported emails</p>
 {panel.leads.map(l=><p className="break-all" key={l.id}>{new Date(l.created).toLocaleDateString()} · {l.domain} · {l.email} <button className="underline" onClick={()=>{if(confirm("Delete this inquiry?"))run(async()=>{await api("delete",{id:l.id});await refresh()})}}>Delete</button></p>)}</fieldset>}
 {busy&&<p role="status">Working… A comparison can take a minute.</p>}{error&&<p role="alert">{error}</p>}
 </section>
}