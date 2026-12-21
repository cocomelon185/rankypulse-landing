import {getServerSession} from "next-auth";
import {authOptions} from "@/lib/auth";
import {account,digest,storage} from "@/lib/report-delivery";
import {supabaseAdmin as db} from "@/lib/supabase";
import {PILOT_PLAN} from "@/lib/agency-pilot-billing";

const reasons=["price","payment","features","later","other"];
const reply=(body:object,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function POST(req:Request){
 if(req.headers.get("origin")!==new URL(req.url).origin||!req.headers.get("content-type")?.startsWith("application/json"))return reply({},403);
 const id=(await getServerSession(authOptions))?.user?.id;
 if(!id)return reply({},401);
 const input=await req.json().catch(()=>null);
 if(!reasons.includes(input?.reason))return reply({},400);
 try{
  await account(id);
  const file=await (await storage()).upload("checkout-feedback/"+digest(id)+".json",Buffer.from(JSON.stringify({reason:input.reason,at:Date.now()})),{contentType:"application/json",upsert:true,cacheControl:"0"});
  return reply({ok:!file.error},file.error?503:200);
 }catch{return reply({},503)}
}

export async function GET(){
 const id=(await getServerSession(authOptions))?.user?.id;
 if(!id)return reply({},401);
 const admin=await db.from("users").select("role").eq("id",id).single();
 if(admin.error||admin.data?.role!=="admin")return reply({},403);
 try{
  const rows=await db.from("agency_subscriptions").select("*").eq("plan_id",PILOT_PLAN).limit(500);
  if(rows.error)throw Error();
  const stage={creating:0,open:0,openOver24Hours:0,ageUnknown:0,paidPeriodRecorded:0,other:0};
  for(const row of rows.data||[]){
   if(row.paid_until){stage.paidPeriodRecorded++;continue}
   if(row.status==="pilot_creating"){stage.creating++;continue}
   if(row.status!=="pilot_created"){stage.other++;continue}
   stage.open++;
   const when=Date.parse(row.created_at||"");
   if(!Number.isFinite(when))stage.ageUnknown++;
   else if(Date.now()-when>=86400000)stage.openOver24Hours++;
  }
  const bucket=await storage();
  const files=await bucket.list("checkout-feedback",{limit:100,sortBy:{column:"updated_at",order:"desc"}});
  if(files.error)throw Error();
  const counts:Record<string,number>={price:0,payment:0,features:0,later:0,other:0};
  let unread=0;
  for(let n=0;n<files.data.length;n+=10)await Promise.all(files.data.slice(n,n+10).map(async f=>{
    const r=await bucket.download("checkout-feedback/"+f.name);
    if(!r.data){unread++;return}
    const code=JSON.parse(await r.data.text()).reason;
    if(reasons.includes(code))counts[code]++;else unread++;
  }));
  return reply({stage,counts,unread,note:"Up to 500 Pro records including tests. Open over 24 hours is a possible abandonment, not a confirmed loss. Latest answer per account for up to 100 recent respondents. Paid periods are not revenue."});
 }catch{return reply({},503)}
}
