import {baseline} from "@/lib/progress";
import {measure} from "@/lib/report-delivery";
import {getServerSession} from "next-auth";
import {authOptions} from "@/lib/auth";
import {account,deliver,digest,list,openLink,publish,read,remove,save,validDomain,type Job} from "@/lib/report-delivery";
export const maxDuration=60;
const fail=(error:string,status=400)=>Response.json({error},{status});
export async function POST(req:Request){
 if(req.headers.get("origin")!==new URL(req.url).origin||!req.headers.get("content-type")?.startsWith("application/json"))return fail("Invalid request",403);
 const b=await req.json().catch(()=>null);
 if(!b||typeof b.action!=="string")return fail("Invalid request");
 try{
  if(b.action==="open"){
   const pdf=await openLink(String(b.key),String(b.password));
   if(!pdf)return fail("Invalid password or unavailable report.",404);
   return new Response(new Uint8Array(pdf),{headers:{"Content-Type":"application/pdf","Content-Disposition":"attachment; filename=homepage-audit.pdf","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
  }
  const session=await getServerSession(authOptions);
  const owner=session?.user?.id;
  if(!owner)return fail("Sign in to manage reports.",401);
  const uid=digest(owner),folder="links/"+uid,schedule="schedules/"+uid+".json";
  if(b.action==="cancel"){await remove(schedule);await remove("history/"+uid+".json");return Response.json({ok:true})}
  if(b.action==="revoke"&&/^[a-f0-9]{36}$/.test(String(b.id))){await remove(folder+"/"+b.id+".json");return Response.json({ok:true})}
  const user=await account(owner);
  if(b.action==="list"){
   const j=await read(schedule);
   const history=j?await read("history/"+uid+".json"):null;
   const files=await list(folder);
   const links=await Promise.all(files.map(async file=>{
    const x=await read(folder+"/"+file);
    return x?.expiry&&x.expiry>Date.now()?{key:uid+"/"+file.slice(0,-5),id:file.slice(0,-5),domain:x.domain,expiry:x.expiry}:null;
   }));
   return Response.json({pro:user.pro,links:links.filter(Boolean),schedule:j?{domain:j.domain,frequency:j.frequency,last:history?.created===j.created?history.last:undefined}:null});
  }
  const sample=b.action==="sample";
  if(!sample&&!user.pro)return fail("Pro access required.",403);
  const domain=sample?"rankypulse.com":String(b.domain||"").trim().toLowerCase().replace(/^www\./,"");
  if(!validDomain(domain))return fail("Enter a domain such as example.com.");
  const job:Job={owner,domain,agency:sample?"RankyPulse":String(b.agency||"").trim().slice(0,80),color:/^#[a-f0-9]{6}$/i.test(b.color)?b.color:"#4338ca",created:Date.now(),frequency:b.frequency==="monthly"?"monthly":"weekly"};
  if(b.action==="publish"){
   if((await list(folder)).length>=20)return fail("Revoke an older link before creating more.");
   return Response.json(await publish(job));
  }
  if(b.action==="schedule"){if(job.frequency==="monthly")job.baseline=baseline(await measure(job));await save(schedule,job,true);return Response.json({ok:true})}
  if(sample||b.action==="send"){
   const period=(sample?"sample-":"manual-")+new Date().toISOString().slice(0,10);
   if(!await deliver(job,period,sample))return fail("Access expired.",403);
   return Response.json({ok:true});
  }
  return fail("Unknown request");
 }catch{return fail("Report unavailable. Check the domain and try again or contact support.",503)}
}