"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {useSession} from "next-auth/react";

type Account={plan:string;profileName?:string;adminAccess:boolean;planExpiresAt?:string;accountUnavailable?:boolean};
export function SettingsClient(){
 const {data:session}=useSession();
 const [account,setAccount]=useState<Account|null>(null);
 const [name,setName]=useState("");
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 useEffect(()=>{
  let active=true;
  fetch("/api/user/plan",{cache:"no-store"}).then(async r=>{
   if(!r.ok)throw Error();
   const d=await r.json();
   if(active){setAccount(d);setName(d.profileName||"")}
  }).catch(()=>{if(active)setMessage("Could not retrieve account. Reload to retry.")});
  return ()=>{active=false};
 },[session?.user?.id]);
 async function save(){
  setBusy(true);setMessage("");
  try{
   const r=await fetch("/api/user/profile-name",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name})});
   if(!r.ok)throw Error();
   const d=await r.json();setName(d.name);setMessage("Name saved. Sign in again to refresh the menu.");
  }catch{setMessage("Name could not be saved. Please try again.")}
  finally{setBusy(false)}
 }
 const card="rounded-2xl bg-[#151b27] border border-white/10 p-6 space-y-4";
 return <main className="max-w-3xl mx-auto space-y-6 text-slate-200">
  <h1 className="text-3xl font-bold text-white">Account settings</h1>
  <section className={card}><h2 className="font-semibold text-xl">Profile</h2>
   <p className="break-all">{session?.user?.email}</p>
   <label className="block">Display name<input maxLength={80} className="block mt-2 w-full rounded-lg p-3 bg-slate-950" value={name} onChange={e=>{setName(e.target.value);setMessage("")}} /></label>
   <button disabled={!account||account.accountUnavailable||busy||!name.trim()} onClick={save} className="rounded-lg bg-indigo-600 px-4 py-2 text-white disabled:opacity-50">{busy?"Saving…":"Save name"}</button>
   <p role="status">{message}</p>
   <Link className="underline" href="/auth/forgot-password">Reset password by email</Link>
   <p className="text-sm">For Google-only accounts, use Google to sign in.</p>
  </section>
  <section className={card}><h2 className="font-semibold text-xl">Billing and access</h2>
   {!account? <p>{message?"Access unavailable":"Checking access…"}</p>:account.accountUnavailable?<p>Access unavailable</p>:account.adminAccess?<p>Administrator access</p>:<>
    <p className="capitalize">{account.plan} plan</p>
    {account.planExpiresAt&&Number.isFinite(Date.parse(account.planExpiresAt))&&<p>{Date.parse(account.planExpiresAt)>Date.now()?"Access ends":"Previous access ended"} {new Date(account.planExpiresAt).toLocaleString()}</p>}
   </>}
   <Link className="underline" href="/pricing">View passes and payment status</Link>
  </section>
  {session?.user?.role==="admin"&&<Link href="/app/settings/data-provider">Data provider settings</Link>}
 </main>
}
