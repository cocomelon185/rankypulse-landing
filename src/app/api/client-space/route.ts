import {account,storage,digest,list} from "@/lib/report-delivery";
import {timingSafeEqual} from "node:crypto";
import {baseline,improvements} from "@/lib/progress";
import {ledger} from "@/lib/checklist";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Cache-Control":"no-store"};
export function OPTIONS(){return new Response(null,{status:204,headers:cors})}
export async function POST(req:Request){
 const deny=()=>new Response(null,{status:404,headers:cors});
 try{
 const {id,password}=await req.json();
 if(!/^[a-f0-9]{48}$/.test(id)||!/^[a-zA-Z0-9_-]{24}$/.test(password))return deny();
 const bucket=await storage();
 async function get(path:string){const r=await bucket.download(path);return r.data?JSON.parse(await r.data.text()):null}
 const cfg=await get("portals/"+id+".json");
 const origin=req.headers.get("origin");
 if(!cfg||cfg.expiry<=Date.now()||!origin||!["https://rankypulse.com",cfg.origin].includes(origin)||!timingSafeEqual(Buffer.from(digest(password)),Buffer.from(cfg.hash)))return deny();
 if(!(await account(cfg.owner)).pro)return deny();
 const dir="snapshots/"+digest(cfg.owner)+"/"+digest(cfg.domain);
 const files=(await list(dir)).sort().reverse().slice(0,6);
 const scans=(await Promise.all(files.map(f=>get(dir+"/"+f)))).filter(x=>x?.domain===cfg.domain&&x.e);
 const reports=scans.map((s,i)=>{
  const point=(x:any)=>baseline({lastScanned:x.date,evidence:x.e,issues:x.issues,score:x.score});
  return [s.date,...ledger(s.e),...improvements(point(s),scans[i+1]?point(scans[i+1]):undefined),...s.issues.map((x:any)=>x.title+" · "+x.howToFix.join(" "))];
 });
 if(!reports.length)reports.push(["No snapshots yet. Ask the agency to save a homepage scan."]);
 return Response.json({agency:cfg.agency,domain:cfg.domain,reports},{headers:{...cors,"Access-Control-Allow-Origin":origin,"Vary":"Origin"}});
 }catch{return deny()}
}