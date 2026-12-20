import {portalHtml} from "@/lib/portal-html";
export function GET(req:Request){
 const id=new URL(req.url).searchParams.get("id")||"";
 if(!/^[a-f0-9]{48}$/.test(id))return new Response(null,{status:404});
 return new Response(portalHtml(id),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex"}});
}