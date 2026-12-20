import {baseline,improvements,type Baseline} from "./progress";
import {ledger} from "./checklist";
import {supabaseAdmin as db} from "@/lib/supabase";
import {effectivePlan} from "@/lib/plan-access";
import {getResend} from "@/lib/resend";
import {createAuditPdf} from "@/lib/export-pdf";
import {randomBytes,createHash,timingSafeEqual} from "node:crypto";

const bucket="rp-private-reports-v1";
const day=86400000;
export const digest=(s:string)=>createHash("sha256").update(s).digest("hex");
export type Job={owner:string;domain:string;agency:string;color:string;frequency:string;created:number;expiry?:number;passwordHash?:string;pdf?:string;last?:string;baseline?:Baseline};
export async function storage(){
 const service=db.storage;
 let info=await service.getBucket(bucket);
 if(!info.data){
  await service.createBucket(bucket,{public:false,fileSizeLimit:2000000,allowedMimeTypes:["application/json"]});
  info=await service.getBucket(bucket);
 }
 if(info.data?.public!==false)throw Error("Storage unavailable");
 return service.from(bucket);
}
export async function save(path:string,j:Job,replace=false){
 const r=await (await storage()).upload(path,Buffer.from(JSON.stringify(j)),{contentType:"application/json",upsert:replace,cacheControl:"0"});
 if(r.error)throw Error("Storage write failed");
}
export async function read(path:string):Promise<Job|null>{
 const r=await (await storage()).download(path);
 if(r.error||!r.data)return null;
 return JSON.parse(await r.data.text());
}
export async function remove(path:string){
 const r=await (await storage()).remove([path]);
 if(r.error)throw Error("Delete failed");
}
export async function list(folder:string){
 const client=await storage();
 const files:string[]=[];
 for(let offset=0;;offset+=100){
  const r=await client.list(folder,{limit:100,offset});
  if(r.error)throw Error("Could not load reports");
  for(const f of r.data)if(f.name.endsWith(".json"))files.push(f.name);
  if(r.data.length<100)return files;
 }
}
export async function account(owner:string){
 const r=await db.from("users").select("email,plan,plan_expires_at,role").eq("id",owner).single();
 if(r.error||!r.data?.email)throw Error("Account unavailable");
 return {email:r.data.email as string,pro:r.data.role==="admin"||effectivePlan(r.data)==="pro"};
}
export function validDomain(d:string){
 return d.length<=253 && /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(d);
}
export async function measure(j:Job){
 if(!validDomain(j.domain))throw Error("Invalid domain");
 const r=await fetch("https://rankypulse.com/api/crawl?fresh=1&domain="+encodeURIComponent(j.domain),{cache:"no-store",redirect:"error",signal:AbortSignal.timeout(35000)});
 if(!r.ok)throw Error("Scan failed");
 const a=await r.json(),e=a.evidence;
 if(!e?.htmlComplete||!Number.isFinite(a.score)||!Array.isArray(a.issues))throw Error("Incomplete scan");
 return a;
}
export async function render(j:Job,monthly=false){
 const a=await measure(j),e=a.evidence;
 const delta=monthly?improvements(baseline(a),j.baseline):[];
 if(monthly)j.baseline=baseline(a);
 const pdf=createAuditPdf({title:monthly?"Monthly homepage progress":"Homepage audit",domain:j.domain,scope:"Homepage HTML and up to five sampled links. Unavailable metrics are excluded.",scannedAt:a.lastScanned,score:e.breakdown?.complete?a.score:-1,
 evidence:[...delta,...ledger(e),"Mobile lab LCP (s) "+(e.labLcpSeconds??"Unavailable"),"Mobile lab CLS "+(e.labCls??"Unavailable"),"URL: "+e.pageUrl,"Title: "+(e.title||"Missing"),"Description: "+(e.metaDescription||"Missing"),"Canonical: "+(e.canonical||"Missing"),"H1 count: "+e.h1Count,"Mobile performance: "+(e.performanceScore??"Unavailable"),...(e.links||[]).map((l:{url:string;status:number|null})=>l.url+" - "+(l.status??"Unavailable"))],
 findings:a.issues.map((i:{title:string;description:string;priority:string;affectedPages:string[];howToFix:string[]})=>({title:i.title,detail:i.description,priority:i.priority,pages:i.affectedPages,recommendations:i.howToFix}))},
 {agencyName:j.agency,primaryColor:j.color});
 return Buffer.from(pdf.output("arraybuffer"));
}
export async function publish(j:Job){
 const password=randomBytes(16).toString("base64url"),id=randomBytes(18).toString("hex");
 const pdf=await render(j);
 const expiry=Date.now()+7*day;
 const key=digest(j.owner)+"/"+id;
 await save("links/"+key+".json",{...j,expiry,passwordHash:digest(password),pdf:pdf.toString("base64")});
 return {key,password,expiry};
}
export async function openLink(key:string,password:string){
 if(!/^[a-f0-9]{64}\/[a-f0-9]{36}$/.test(key)||!/^[A-Za-z0-9_-]{22}$/.test(password))return null;
 const j=await read("links/"+key+".json");
 if(!j?.expiry||j.expiry<=Date.now()||!j.passwordHash||!j.pdf||!timingSafeEqual(Buffer.from(digest(password)),Buffer.from(j.passwordHash)))return null;
 return Buffer.from(j.pdf,"base64");
}
export async function deliver(j:Job,period:string,sample=false){
 const user=await account(j.owner);
 if(!user.pro&&!sample)return false;
 if(sample&&j.domain!=="rankypulse.com")return false;
 const monthly=!sample&&j.frequency==="monthly"&&/^\d{4}-\d\d-\d\d$/.test(period);
 const pdf=await render(j,monthly);
 const result=await getResend().emails.send({
 from:process.env.RESEND_FROM||"RankyPulse <noreply@rankypulse.com>",to:user.email,
 subject:(monthly?"Monthly homepage progress for ":"RankyPulse homepage report for ")+j.domain,
 text:"Your homepage audit is attached. Review the scan scope and evidence before sharing. Manage reports at https://rankypulse.com/app/reports",
 attachments:[{filename:"homepage-audit.pdf",content:pdf}]
 },{idempotencyKey:digest(j.owner+"|"+j.domain+"|"+period)});
 if(result.error||!result.data?.id)throw Error("Email delivery failed");
 return true;
}
export function periodFor(j:Job,now:Date){
 const d=new Date(now);
 if(j.frequency==="weekly")d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);
 else d.setUTCDate(1);
 d.setUTCHours(0,0,0,0);
 return j.created<=d.getTime()?d.toISOString().slice(0,10):null;
}