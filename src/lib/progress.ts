export type Baseline={date:string;score:number|null;findings:{id:string;title:string}[];lcp:number|null;cls:number|null};
export function baseline(a:any):Baseline{
 return {date:a.lastScanned,score:a.evidence.breakdown?.complete?a.score:null,findings:a.issues.map((i:any)=>({id:i.id,title:i.title})),lcp:a.evidence.labLcpSeconds??null,cls:a.evidence.labCls??null};
}
export function improvements(now:Baseline,old?:Baseline){
 if(!old)return ["Baseline recorded "+now.date+". Changes will appear after another measurement."];
 const rows=["Compared with "+old.date];
 for(const [k,label] of [["score","Checklist"],["lcp","Mobile lab LCP (seconds)"],["cls","Mobile lab CLS"]] as const){
  rows.push(label+" · "+(old[k]===null||now[k]===null?"comparison unavailable":old[k]+" to "+now[k]));
 }
 const lab=["performance","layout-shift"];
 const comparable=(id:string)=>!lab.includes(id)||(id==="performance"?old.lcp!==null&&now.lcp!==null:old.cls!==null&&now.cls!==null);
 for(const [a,b,label] of [[old,now,"No longer observed"],[now,old,"Newly observed"]] as const){
  const diff=a.findings.filter(x=>comparable(x.id)&&!b.findings.some(y=>x.id===y.id));
  rows.push(label+" · "+(diff.map(x=>x.title).join(", ")||"None among comparable checks"));
 }
 rows.push("Homepage samples and lab conditions can vary. Confirm changes on the site.");
 return rows;
}