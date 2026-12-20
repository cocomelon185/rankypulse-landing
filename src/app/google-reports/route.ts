import {getServerSession} from "next-auth";
import {authOptions} from "@/lib/auth";
export async function GET(req:Request){
 if(!(await getServerSession(authOptions))?.user?.id)return Response.redirect(new URL("/auth/signin?callbackUrl=%2Fgoogle-reports",req.url));
 const id=process.env.GOOGLE_CLIENT_ID||"";
 if(!/^[a-zA-Z0-9.-]+$/.test(id))return new Response("Google reporting is not configured",{status:503});
 return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Google reporting · RankyPulse</title>
 <style>body{font:16px/1.55 system-ui;background:#f1f5fa;color:#18304c;margin:5vh auto;padding:16px;max-width:840px}section{background:white;padding:24px;border-radius:18px;margin:18px 0}input,button{font:inherit;padding:10px;border:1px solid #bcc8d2;border-radius:10px;max-width:100%;box-sizing:border-box}button{background:#4232b4;color:white;cursor:pointer}p{white-space:pre-wrap}td,th{padding:8px;text-align:left;border-bottom:1px solid #dce3ec}table{width:100%;font-size:14px}@media print{button,input{display:none}}</style>
 <body><h1>Google performance report</h1><p id="dates"></p><p>Choose a service below to request read-only access. Google permissions can cover multiple properties. This window queries only the property you enter. <a href="/privacy#google-reporting" target="_blank" rel="noopener">Privacy and revocation</a></p>
 <section><h2>Search Console</h2><label>Property as registered<br><input id="gsc" placeholder="sc-domain:example.com"></label> <button id="search">Connect Search Console</button><div id="searchResult" role="status"></div></section>
 <section><h2>GA4 and AI referrals</h2><label>GA4 numeric property ID<br><input id="ga" inputmode="numeric"></label> <button id="analytics">Connect Analytics</button><div id="analyticsResult" role="status"></div>
 <p>Counts use session sources for chatgpt.com, chat.openai.com, gemini.google.com and perplexity.ai. Direct visits, unattributed sessions and mentions without clicks cannot be counted. Google may aggregate low-volume sources.</p></section>
 <button id="print">Print or save PDF</button><p>Read-only access for this window. No token is stored by RankyPulse. Close the window when finished.</p>
 <script src="https://accounts.google.com/gsi/client" async></script>
 <script src="/google-report.js"></script><div id="client" data-id="${id}"></div></body></html>`,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"private, no-store","X-Robots-Tag":"noindex"}})
}