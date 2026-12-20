import {storage,list,read,remove,save,deliver,periodFor} from "@/lib/report-delivery";
export const maxDuration=300;
export async function GET(req:Request){
 if(!process.env.CRON_SECRET||req.headers.get("authorization")!=="Bearer "+process.env.CRON_SECRET)return new Response(null,{status:401});
 const now=new Date();
 let sent=0,failed=0,expired=0;
 const jobs=await list("schedules");
 while(jobs.length){
 await Promise.all(jobs.splice(0,3).map(async file=>{
 try{
 const path="schedules/"+file,j=await read(path);
 if(!j)throw Error();
 const period=periodFor(j,now);
 if(!period)return;
 const history=await read("history/"+file);
 if(history?.created===j.created&&history.last===period)return;
 if(history?.created===j.created&&history.baseline)j.baseline=history.baseline;
 if(await deliver(j,period)){
  sent++;
  const current=await read(path);
  if(current?.created===j.created)await save("history/"+file,{...j,last:period},true);
 }
 }catch{failed++}
 }));
 }
 const client=await storage();
 for(let offset=0;;offset+=100){
 const folders=await client.list("links",{limit:100,offset});
 if(folders.error)throw Error("Cleanup failed");
 for(const f of folders.data){
 const dir="links/"+f.name;
 const files=await client.list(dir,{limit:100});
 for(const file of files.data||[]){
 if(Date.parse(file.created_at)+604800000<=now.getTime()){await remove(dir+"/"+file.name);expired++}
 }
 }
 if(folders.data.length<100)break;
 }
 return Response.json({sent,failed,expired},{status:failed?503:200});
}