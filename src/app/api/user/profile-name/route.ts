import {getServerSession} from "next-auth";
import {authOptions} from "@/lib/auth";
import {supabaseAdmin} from "@/lib/supabase";
export async function POST(req:Request){
 if(req.headers.get("origin")!==new URL(req.url).origin||!req.headers.get("content-type")?.startsWith("application/json"))return new Response(null,{status:403});
 const session=await getServerSession(authOptions);
 if(!session?.user?.id)return new Response(null,{status:401});
 const body=await req.json().catch(()=>null);
 const name=typeof body?.name==="string"?body.name.trim():"";
 if(!name||name.length>80||/[<>\x00-\x1f]/.test(name))return new Response(null,{status:400});
 const {data,error}=await supabaseAdmin.from("users").update({name}).eq("id",session.user.id).select("name").single();
 if(error||!data)return new Response(null,{status:503});
 return Response.json({name:data.name});
}