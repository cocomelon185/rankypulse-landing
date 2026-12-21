import {getServerSession} from "next-auth";
import {authOptions} from "@/lib/auth";
import {digest,read,save,render,validDomain,type Job} from "@/lib/report-delivery";

export const maxDuration=60;
const fail=(error:string,status:number)=>Response.json({error},{status});
function download(job:Job) {
  if(!job.pdf) return fail("Report unavailable. Please contact support.",503);
  return new Response(new Uint8Array(Buffer.from(job.pdf,"base64")),{
    headers:{"Content-Type":"application/pdf","Content-Disposition":"attachment; filename=branded-homepage.pdf",
    "Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}
  });
}
export async function POST(req:Request){
  if(req.headers.get("origin")!==new URL(req.url).origin || !req.headers.get("content-type")?.startsWith("application/json")) return fail("Invalid origin",403);
  const owner=(await getServerSession(authOptions))?.user?.id;
  if(!owner) return fail("Sign in to create your report.",401);
  const path="first-reports/"+digest(owner)+".json";
  const input=await req.json().catch(()=>null);
  try {
    const existing=await read(path);
    if(input?.action==="status") return Response.json({domain:existing?.domain??null},{headers:{"Cache-Control":"private, no-store"}});
    if(input?.action==="download") return existing ? download(existing) : fail("No saved report found.",404);
    if(input?.action!=="create") return fail("Invalid action",400);
    if(existing) return fail("Your free report is already saved. Download it again below.",409);
    const domain=typeof input.domain==="string"?input.domain.trim().toLowerCase():"";
    const agency=typeof input.agency==="string"?input.agency.trim():"";
    if(!validDomain(domain)||!agency||agency.length>60||/[\x00-\x1f\x7f]/.test(agency)||typeof input.color!=="string"||!/^#[a-f0-9]{6}$/i.test(input.color)) return fail("Check the public domain, agency name and color.",400);
    const job:Job={owner,domain,agency,color:input.color,frequency:"once",created:Date.now()};
    const pdf=await render(job);
    job.pdf=pdf.toString("base64");
    // Atomic create only. Never serve the losing request's PDF.
    try { await save(path,job,false); }
    catch { if(await read(path))return fail("Your first report has already been saved.",409); throw Error("save"); }
    return download(job);
  } catch { return fail("We could not complete the report. Refresh to check for a saved copy or retry.",503); }
}
