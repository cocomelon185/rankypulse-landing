import {getServerSession} from "next-auth";
import {authOptions} from "@/lib/auth";
import {account,storage,list,remove,digest,validDomain} from "@/lib/report-delivery";
import {randomUUID} from "node:crypto";
export const maxDuration=60;
const fail=(error:string,status=400)=>Response.json({error},{status});
type Config={owner:string;id:string;name:string};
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
  await write(folder+"/"+id+".json",{email,domain,id,created:new Date().toISOString(),agency:cfg.name,consent:true},true);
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
 if(b.action==="dashboard"){
  const cfg=await read<Config>(config);
  const files=await list(folder);
  const leads=await Promise.all(files.map(f=>read(folder+"/"+f)));
  return Response.json({pro,key:cfg?.id,name:cfg?.name,leads:leads.filter(Boolean)});
 }
 if(!pro)return fail("Pro required",403);
 if(b.action==="enable"){
  const name=String(b.name||"").trim();
  if(!name||name.length>70)return fail("Enter your agency name");
  const cfg={owner,id:randomUUID(),name};
  await write(config,cfg);
  try{await write("widgets/"+cfg.id+".json",cfg)}catch{await remove(config);throw Error()}
  return Response.json({ok:true});
 }
 if(!validDomain(domain))return fail("Enter a public domain");
 const dir="snapshots/"+uid+"/"+digest(domain);
 if(b.action==="history"){
  const files=(await list(dir)).sort().reverse().slice(0,12);
  return Response.json({history:(await Promise.all(files.map(f=>read(dir+"/"+f)))).filter(Boolean)});
 }
 if(b.action!=="scan")return fail("Invalid action");
 const r=await fetch("https://rankypulse.com/api/crawl?fresh=1&domain="+encodeURIComponent(domain),{cache:"no-store",redirect:"error",signal:AbortSignal.timeout(35000)});
 const a=await r.json();
 if(!r.ok||!a.evidence?.htmlComplete||!Number.isFinite(a.score)||a.domain!==domain)return fail("Complete scan unavailable for "+domain+". Try again later.",422);
 const scan={domain,score:a.score,date:a.lastScanned,e:a.evidence,issues:a.issues};
 await write(dir+"/"+Date.now()+"-"+randomUUID()+".json",scan);
 return Response.json(scan);
 }catch{return fail("Could not complete this request. Refresh and retry.",503)}
}