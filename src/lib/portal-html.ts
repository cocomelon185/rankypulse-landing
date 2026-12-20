export function portalHtml(id:string){
 if(!/^[a-f0-9]{48}$/.test(id))throw Error();
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><title>Client reports</title>
<style>body{margin:8vh auto;max-width:780px;background:#eef3fa;color:#152d46;font:17px/1.55 system-ui;padding:20px}main{background:white;border-top:6px solid #087973;padding:6%;border-radius:14px}button,input{border:1px solid #adbed0;padding:13px;border-radius:9px;font:inherit;max-width:100%;box-sizing:border-box}button{background:#126365;color:white;cursor:pointer}section{white-space:pre-wrap;overflow-wrap:anywhere;border-top:1px solid #dde5ef;padding:18px 0}h1{overflow-wrap:anywhere}@media print{form,button{display:none}}</style>
<main><h1>Client reports</h1><form><label>Portal password<br><input type=password required maxlength=32 autocomplete=current-password></label> <button>Open reports</button></form><p role=status></p><article></article></main>
<script>
const form=document.querySelector('form'),input=document.querySelector('input'),msg=document.querySelector('p'),out=document.querySelector('article');
form.onsubmit=async e=>{e.preventDefault();msg.textContent="Checking access…";out.replaceChildren();
try{const r=await fetch("https://rankypulse.com/api/client-space",{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:"${id}",password:input.value})});if(!r.ok)throw Error();
const d=await r.json();form.hidden=true;document.querySelector("h1").textContent=d.agency;msg.textContent=d.domain+" · Homepage reports";
for(const report of d.reports){const s=document.createElement("section");s.textContent=report.join("\\n");out.append(s)}
for(const label of ["Print / Save PDF","Lock"]){const b=document.createElement('button');b.textContent=label;b.onclick=()=>label==="Lock"?location.reload():window.print();out.append(b)}
}catch{msg.textContent="Check the password, portal address and expiry with your agency."}finally{input.value=""}};
</script></html>`
}