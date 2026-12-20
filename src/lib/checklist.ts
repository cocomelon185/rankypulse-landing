import type {HomepageAuditEvidence} from "./audit-data";
export function grade(e:HomepageAuditEvidence){
 const b=e.breakdown;
 if(!b)return "Legacy scan — rescan for details";
 return b.complete?b.points+"/100": "Partial · "+b.points+" earned from "+b.measured+" measured points";
}
export function groups(e:HomepageAuditEvidence){
 const checks=e.breakdown?.checks??[];
 return ["Technical SEO","Content","Indexing","Performance"].map(name=>{
  const items=checks.filter(c=>c.group===name);
  const max=items.reduce((n,c)=>n+(c.loss===null?0:c.max),0);
  const points=max-items.reduce((n,c)=>n+(c.loss??0),0);
  return {name,items,result:max?points+"/"+max+(max<25?" measured":""):"Unavailable"};
 });
}
export function ledger(e:HomepageAuditEvidence){
 return [grade(e),...groups(e).flatMap(g=>[g.name+" "+g.result,...g.items.map(c=>c.label+" — "+(c.loss===null?"Unavailable":c.loss?"-"+c.loss+" points":"Passed"))])];
}