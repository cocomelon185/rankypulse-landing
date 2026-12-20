import {getResend} from "@/lib/resend";
import {supabaseAdmin} from "@/lib/supabase";
import {graph} from "@/lib/advanced";
import {getServerSession} from "next-auth";
import {authOptions} from "@/lib/auth";
import {account,storage,list,remove,digest,validDomain} from "@/lib/report-delivery";
import {randomUUID,randomBytes} from "node:crypto";
export const maxDuration=60;
const fail=(error:string,status=400)=>Response.json({error},{status});
type Lead={email:string;domain:string;id:string;stage?:string;due?:string;created:string};
type Config={owner:string;id:string;name:string;alerts?:boolean};
const throttle=new Map<string,number>();
async function read<T>(path:string):Promise<T|null>{
 const r=await (await storage()).download(path);
 return r.data?JSON.parse(await r.data.text()):null;
}
async function write(path:string,data:unknown,upsert=false){
 const r=await (await storage()).upload(path,Buffer.from(JSON.stringify(data)),{contentType:"application/json",upsert,cacheControl:"0"});
 if(r.error)throw Error();
}
export async function POST(req:Request){
 if(req.headers.get("origin")!==new URL(req.url).origin||!req.headers.get("content-type")?.startsWith("application/json"))return fail("Invalid request",403);
 const b=await req.json().catch(()=>null);
 if(!b)return fail("Invalid request");
 const domain=String(b.domain||"").trim().toLowerCase().replace(/^https?:\/\//,"").split("/")[0].replace(/^www\./,"");
 try{
 if(b.action==="identify"||b.action==="lead"){
  if(!/^[0-9a-f-]{36}$/.test(b.key))return fail("Invalid widget");
  const cfg=await read<Config>("widgets/"+b.key+".json");
  if(!cfg||!(await account(cfg.owner)).pro)return fail("Widget unavailable",404);
  if(b.action==="identify")return Response.json({name:cfg.name});
  const email=String(b.email||"").trim().toLowerCase();
  if(!validDomain(domain)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||b.consent!==true||b.name!==cfg.name)return fail("Check your domain, email and consent.");
  const ip=digest(req.headers.get("x-forwarded-for")?.split(",")[0]||"unknown");
  if((throttle.get(ip)||0)>Date.now())return fail("Please wait a minute.",429);
  if(throttle.size>5000)throttle.clear();
  throttle.set(ip,Date.now()+60000);
  const folder="inquiries/"+digest(cfg.owner);
  if((await list(folder)).length>=100)return fail("This form is full.",409);
  const id=digest(email+"|"+domain);
  const path=folder+"/"+id+".json";
  if(!await read(path)){
   await write(path,{email,domain,id,created:new Date().toISOString(),agency:cfg.name,consent:true,stage:"New"});
   if(cfg.alerts){
    try{
     const recipient=await account(cfg.owner);
     const result=await getResend().emails.send({
      from:process.env.RESEND_FROM||"RankyPulse <noreply@rankypulse.com>",to:recipient.email,
      subject:"New website audit inquiry",text:"A visitor requested follow-up. Review your private inquiry inbox at https://rankypulse.com/app/reports"
     },{idempotencyKey:digest(cfg.id+"|"+id)});
     if(result.error)console.warn("Lead alert unavailable");
    }catch{console.warn("Lead alert unavailable")}
   }
  }
  return Response.json({domain});
 }
 const owner=(await getServerSession(authOptions))?.user?.id;
 if(!owner)return fail("Sign in",401);
 const uid=digest(owner),folder="inquiries/"+uid,config="agency/"+uid+".json";
 const pro=(await account(owner)).pro;
 if(b.action==="delete"&&/^[a-f0-9]{64}$/.test(b.id)){await remove(folder+"/"+b.id+".json");return Response.json({ok:true})}
 if(b.action==="disable"){
  const cfg=await read<Config>(config);
  if(!cfg)return fail("No widget found");
  await remove("widgets/"+cfg.id+".json");await remove(config);return Response.json({ok:true});
 }
 if(b.action==="revokePortal"&&/^[a-f0-9]{48}$/.test(b.id)){
  const path="portals/"+b.id+".json";
  const item=await read<{owner:string}>(path);
  if(item?.owner!==owner)return fail("Unavailable",404);
  await remove(path);await remove("clients/"+uid+"/"+b.id+".json");return Response.json({ok:true});
 }
 if(b.action==="dashboard"){
  const cfg=await read<Config>(config);
  const files=await list(folder);
  const leads=await Promise.all(files.map(f=>read(folder+"/"+f)));
  const clients=await list("clients/"+uid);const portals=await Promise.all(clients.map(f=>read("clients/"+uid+"/"+f)));return Response.json({alerts:!!cfg?.alerts,portals:portals.filter(Boolean),pro,key:cfg?.id,name:cfg?.name,leads:leads.filter(Boolean)});
 }
 if(b.action==="follow"&&/^[a-f0-9]{64}$/.test(b.id)&&["New","Contacted","Qualified","Won","Closed"].includes(b.stage)&&/^(?:\d{4}-\d\d-\d\d)?$/.test(b.due)){
  const path=folder+"/"+b.id+".json",lead=await read<Lead>(path);
  if(!lead)return fail("Lead unavailable",404);
  await write(path,{...lead,stage:b.stage,due:b.due},true);return Response.json({ok:true})
 }
 if(b.action==="graph"&&validDomain(domain)){
  const jobs=await supabaseAdmin.from("crawl_jobs").select("id,created_at").eq("user_id",owner).eq("domain",domain).eq("status","completed").order("created_at",{ascending:false}).limit(1);
  const j=jobs.data?.[0];
  if(!j)return fail("Complete a site audit for this domain first.");
  const rows=await supabaseAdmin.from("audit_pages").select("url,metadata").eq("job_id",j.id).neq("url","__site_level__").limit(1000);
  if(rows.error)throw Error();
  return Response.json({...graph(rows.data,domain,String(b.inventory||"").slice(0,200000)),date:j.created_at});
 }
 if(!pro)return fail("Pro required",403);
 if(b.action==="alerts"){
  const cfg=await read<Config>(config);
  if(!cfg)return fail("Enable your widget first");
  const next={...cfg,alerts:b.enabled===true};
  await write("widgets/"+cfg.id+".json",next,true);await write(config,next,true);
  return Response.json({ok:true});
 }
 if(b.action==="enable"){
  const name=String(b.name||"").trim();
  if(!name||name.length>70)return fail("Enter your agency name");
  const cfg={owner,id:randomUUID(),name};
  await write(config,cfg);
  try{await write("widgets/"+cfg.id+".json",cfg)}catch{await remove(config);throw Error()}
  return Response.json({ok:true});
 }
 if(!validDomain(domain))return fail("Enter a public domain");
 if(b.action==="portal"){
  const agency=String(b.name||"").trim().slice(0,75);
  const host=String(b.host||"").toLowerCase().trim();
  if(!agency||(host&&!validDomain(host)))return fail("Specify your agency and a valid optional host name.");
  if((await list("clients/"+uid)).length>=30)return fail("Revoke an older portal first.");
  const id=randomBytes(24).toString("hex"),password=randomBytes(18).toString("base64url"),expiry=Date.now()+30*86400000;
  const data={domain,id,agency,expiry,origin:host?"https://"+host:""};
  await write("clients/"+uid+"/"+id+".json",data);
  try{await write("portals/"+id+".json",{...data,owner,hash:digest(password)})}catch{await remove("clients/"+uid+"/"+id+".json");throw Error()}
  return Response.json({...data,password});
 }
 const dir="snapshots/"+uid+"/"+digest(domain);
 if(b.action==="history"){
  const files=(await list(dir)).sort().reverse().slice(0,12);
  return Response.json({history:(await Promise.all(files.map(f=>read(dir+"/"+f)))).filter(Boolean)});
 }
 if(b.action!=="scan")return fail("Invalid action");
 const r=await fetch("https://rankypulse.com/api/crawl?fresh=1&domain="+encodeURIComponent(domain),{cache:"no-store",redirect:"error",signal:AbortSignal.timeout(35000)});
 const a=await r.json();
 if(!r.ok||!a.evidence?.htmlComplete||!Number.isFinite(a.score)||a.domain!==domain)return fail("Complete scan unavailable for "+domain+". Try again later.",422);
 const scan={domain,score:a.score,date:a.lastScanned,advanced:a.advanced,e:a.evidence,issues:a.issues};
 await write(dir+"/"+Date.now()+"-"+randomUUID()+".json",scan);
 return Response.json(scan);
 }catch{return fail("Could not complete this request. Refresh and retry.",503)}
}