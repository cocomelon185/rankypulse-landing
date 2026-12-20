export type Signals={
 words:number;topics:string[];headings:string[];images:number;imageChecks:string[];
 schema:string[];types:string[];readiness:string[];rendered:string[];hash?:string;chain?:string[]
};
function plain(s:string){return s.replace(/<[^>]+>/g," ").replace(/&(?:nbsp|amp|quot|#\d+);/gi," ").replace(/\s+/g," ").trim()}
const stop=new Set("your their with this that from about more have will they them there these into been what home page contact free login sign learn click read privacy terms rights reserved website".split(" "));
export function terms(s:string){return (s.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu)||[]).filter(w=>!stop.has(w))}
export function content(html:string){
 const stripped=html.replace(/<!--[\s\S]*?-->|<(script|style|template|noscript|nav|footer|header|svg)\b[^>]*>[\s\S]*?<\/\1\s*>/gi," ");
 return plain(stripped.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1]??stripped.replace(/<head\b[^>]*>[\s\S]*?<\/head>/i," ")).toLowerCase()
}
export function signals(raw:string,psi?:any):Signals{
 const html=raw.replace(/<!--[\s\S]*?-->/g,"");
 const text=content(html),words=text?text.split(/\s+/).length:0;
 const body=html.replace(/<(script|style|template|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi," ");
 const headings=Array.from(body.matchAll(/<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]>/gi),m=>plain(m[1]).slice(0,110)).filter(Boolean).slice(0,40);
 const counts=new Map<string,number>();
 for(const w of terms(text))counts.set(w,(counts.get(w)||0)+1);
 const topics=[...counts.entries()].sort((a,b)=>b[1]-a[1]).slice(0,45).map(([w])=>w);
 const imgs=body.match(/<img\b[^>]*>/gi)||[], imageChecks:string[]=[];
 imgs.forEach((tag,i)=>{
  const notes=[];
  if(!/\salt\s*=/i.test(tag))notes.push("add alt text or mark decorative");
  if(!/\swidth\s*=/i.test(tag)||!/\sheight\s*=/i.test(tag))notes.push("reserve dimensions");
  if(!/\ssrcset\s*=/i.test(tag)&&/\.(jpe?g|png)\b/i.test(tag))notes.push("review responsive sizes and modern formats");
  if(notes.length&&imageChecks.length<20)imageChecks.push("Image "+(i+1)+" · "+notes.join(", "));
 });
 const schema:string[]=[],types:string[]=[];
 let scripts=0;
 for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
  if(!/\btype\s*=\s*["']?application\/ld\+json/i.test(m[1]))continue;
  scripts++;
  try{
   const value=JSON.parse(m[2]);
   const roots=Array.isArray(value)?value:[value];
   if(!roots.length)schema.push("Empty JSON-LD array");
   for(const root of roots){
    if(!root?.["@context"])schema.push("Check missing @context on root "+scripts);
    const nodes=root?.["@graph"]??[root];
    if(!Array.isArray(nodes)||!nodes.length){schema.push("Check @graph structure");continue}
    for(const n of nodes.slice(0,100)){
     const kind=[n?.["@type"]].flat().filter(k=>typeof k==="string"&&k.trim());
     if(!kind.length){schema.push("Review node without @type");continue}
     types.push(...kind);
     for(const k of kind){
      if(["Product","Organization","Person"].includes(k)&&!n.name)schema.push(k+" · check name");
      if(/Article$/.test(k)&&!n.headline)schema.push(k+" · check headline");
      if(k==="FAQPage"&&!n.mainEntity)schema.push("FAQPage · check mainEntity");
      if(k==="Product"&&!n.offers&&!n.review&&!n.aggregateRating)schema.push("Product · check offers or reviews");
     }
    }
   }
  }catch{schema.push("Malformed JSON-LD in block "+scripts)}
 }
 if(!scripts)schema.push("No JSON-LD found");
 const readiness:string[]=[];
 if(words<200)readiness.push("Review content depth and add original evidence where useful");
 if(headings.length<2)readiness.push("Add descriptive headings for separate questions");
 if(!/<(?:time|address)\b|\b(?:author|dateModified|datePublished)\b/i.test(body+" "+html.match(/<script[^>]+ld\+json[^>]*>[\s\S]*?<\/script>/gi)?.join(" ")))readiness.push("Review visible authorship and publication dates");
 if(!/<a\b[^>]*href=["']https?:/i.test(body))readiness.push("Check supporting links to original sources");
 if(schema.length)readiness.push("Review structured data before publishing");
 if(/<meta\b[^>]*(?:noindex|content=["']none["'])/i.test(body))readiness.push("Review index restrictions before expecting discovery");
 const audits=psi?.lighthouseResult?.audits;
 const rendered:string[]=[];
 for(const key of ["document-title","meta-description","image-alt","link-text","structured-data","dom-size","dom-size-insight","image-delivery-insight","uses-responsive-images","offscreen-images","modern-image-formats"]){
  const a=audits?.[key];
  if(!a||a.scoreDisplayMode==="notApplicable"||a.scoreDisplayMode==="error")continue;
  if(a.displayValue||typeof a.score==="number")rendered.push((a.title||key)+" · "+(a.displayValue|| (a.score===1?"passed":"review")));
 }
 return {words,topics,headings,images:imgs.length,imageChecks,schema:[...new Set(schema)].slice(0,20),types:[...new Set(types)].slice(0,30),readiness,rendered};
}
type Page={url:string;metadata?:{outbound_links?:string[];advanced?:Signals;title?:string}};
function key(s:string,domain:string){try{const u=new URL(s,"https://"+domain);if(!/^https?:$/.test(u.protocol)||u.hostname.replace(/^www\./,"")!==domain)return "";return u.pathname.replace(/\/+$/,"")+u.search||"/"}catch{return ""}}
export function graph(pages:Page[],domain:string,inventory:string){
 const linked=new Set<string>(),copies=new Map<string,string[]>(),rows:string[]=[];
 const targets=new Map<string,string[]>(),sources=new Map<string,Set<string>>();
 for(const p of pages){
  const id=key(p.url,domain),m=p.metadata,a=m?.advanced;if(!id||!m)continue;
  const out=new Set((m.outbound_links||[]).map(x=>key(x,domain)).filter(x=>x&&x!==id));
  out.forEach(x=>linked.add(x));sources.set(id,out);
  if(!a)continue;
  if(a.hash)copies.set(a.hash,[...(copies.get(a.hash)||[]),id]);
  if(a.words<200)rows.push(id+" · "+a.words+" words · check depth against search intent");
  if(a.chain&&a.chain.length>2)rows.push("Redirect chain · "+a.chain.join(" → "));
  if(a.schema.length)rows.push(id+" · "+a.schema.join(" / "));
  if(a.imageChecks.length)rows.push(id+" · "+a.imageChecks.slice(0,3).join(" / "));
  for(const w of new Set(terms((m.title||"")+" "+a.headings.slice(0,2).join(" "))))targets.set(w,[...(targets.get(w)||[]),id]);
 }
 const opportunities:string[]=[];
 for(const p of pages){
  if(opportunities.length>=60)break;
  const id=key(p.url,domain),a=p.metadata?.advanced;if(!a)continue;
  const hits=new Map<string,string[]>();
  for(const w of a.topics)for(const target of (targets.get(w)||[]).slice(0,30)){
   if(target!==id&&!sources.get(id)?.has(target))hits.set(target,[...(hits.get(target)||[]),w]);
  }
  const best=[...hits].sort((a,b)=>b[1].length-a[1].length)[0];
  if(best&&best[1].length>=2)opportunities.push(id+" → "+best[0]+" · shared terms "+best[1].slice(0,4).join(", "));
 }
 const urls=inventory.includes("<loc>")?Array.from(inventory.matchAll(/<loc>\s*([^<]+)<\/loc>/gi),m=>m[1].trim().replace(/&amp;/g,"&")):inventory.split(/\s+/);
 const candidates=new Set([...sources.keys(),...urls.filter(x=>/^https?:\/\/|^\//.test(x)).map(x=>key(x,domain))]);
 return {pages:sources.size,enriched:pages.filter(p=>p.metadata?.advanced).length,issues:rows.slice(0,200),duplicates:[...copies.values()].filter(g=>g.length>1).map(g=>g.join(" = ")),orphans:sources.size?[...candidates].filter(x=>x&&x!=="/"&&!linked.has(x)).slice(0,150):[],opportunities};
}
export function gaps(base:Signals,other:Signals){
 const known=new Set([...base.topics,...terms(base.headings.join(" "))]);
 return other.headings.map(h=>({heading:h,missing:[...new Set(terms(h).filter(w=>!known.has(w)))]})).filter(r=>r.missing.length).map(r=>r.heading+" · "+r.missing.join(", ")).slice(0,20)
}