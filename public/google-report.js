(()=>{
 const el=id=>document.getElementById(id);
 const day=n=>new Date(Date.now()-n*86400000).toISOString().slice(0,10);
 const periods=[{startDate:day(30),endDate:day(3)},{startDate:day(58),endDate:day(31)}];
 el("dates").textContent=periods.map(x=>x.startDate+" to "+x.endDate).join(" compared with ");
 el("print").onclick=()=>window.print();
 async function post(url,token,data){
  const res=await fetch(url,{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(data),credentials:"omit",redirect:"error"});
  if(!res.ok)throw Error("Google returned "+res.status+". Check property access, the selected ID and enabled API.");
  return res.json();
 }
 async function report(kind,id,token,period){
  if(kind==="search"){
   const data=await post("https://www.googleapis.com/webmasters/v3/sites/"+encodeURIComponent(id)+"/searchAnalytics/query",token,period);
   const r=data.rows?.[0];
   return {"Clicks":r?.clicks,"Impressions":r?.impressions,"CTR (%)":r?+(100*r.ctr).toFixed(2):undefined,"Average position":r?+r.position.toFixed(2):undefined};
  }
  const url="https://analyticsdata.googleapis.com/v1beta/properties/"+id+":runReport";
  const query={dateRanges:[period],metrics:[{name:"sessions"}]};
  const rows=await post(url,token,{...query,dimensions:[{name:"sessionSource"}],limit:"100000"});
  const total=await post(url,token,query);
  const result={"Sessions":total.rows?.[0]?Number(total.rows[0].metricValues[0].value):undefined};
  const hosts={"ChatGPT":["chatgpt.com","chat.openai.com"],"Gemini":["gemini.google.com"],"Perplexity":["perplexity.ai"]};
  for(const [name,domains] of Object.entries(hosts)){
   let n=0;
   for(const row of rows.rows||[]){
    const host=row.dimensionValues[0].value.toLowerCase().replace(/^https?:\/\//,"").split("/")[0];
    if(domains.some(d=>host===d||host.endsWith("."+d)))n+=Number(row.metricValues[0].value);
   }
   result[name+" referrals"]=!rows.rows?.length||rows.rowCount>rows.rows.length?undefined:n;
  }
  return result;
 }
 for(const kind of ["analytics","search"]){
  const out=el(kind+"Result"),box=el(kind==="search"?"gsc":"ga");
  box.oninput=()=>out.replaceChildren();
  el(kind).onclick=()=>{
   const id=box.value.trim();
   if(!(kind==="search"?/^(sc-domain:[a-z0-9.-]+|https?:\/\/[^ ]+\/)$/i:/^\d+$/).test(id)){out.textContent="Enter the exact property first.";return}
   if(!window.google?.accounts?.oauth2){out.textContent="Google authorization could not load. Check browser permissions and retry.";return}
   out.textContent="Waiting for Google approval…";
   const client=google.accounts.oauth2.initTokenClient({client_id:el("client").dataset.id,scope:"https://www.googleapis.com/auth/"+(kind==="search"?"webmasters.readonly":"analytics.readonly"),include_granted_scopes:false,
    error_callback:()=>{out.textContent="Authorization window closed or blocked."},
    callback:async t=>{
     if(!t.access_token){out.textContent="Access was not granted.";return}
     try{
      const [a,b]=await Promise.all(periods.map(p=>report(kind,id,t.access_token,p)));
      if(box.value.trim()!==id)return;
      const table=document.createElement("table");
      for(const row of [["Metric","Latest","Prior","Change"],...Object.keys(a).map(k=>[k,a[k],b[k],a[k]!=null&&b[k]!=null?+(a[k]-b[k]).toFixed(2):undefined])]){
       const tr=table.insertRow();for(const v of row)tr.insertCell().textContent=v??"N/A";
      }
      out.replaceChildren(document.createTextNode(id),table);
     }catch(e){out.textContent=e.message}
    }
   });
   client.requestAccessToken();
  }
 }
})();