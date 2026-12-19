import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase";
import { effectivePlan } from "@/lib/plan-access";
import { pilotEnabled, PILOT_PLAN, PILOT_OFFER, validPilotLink } from "@/lib/agency-pilot-billing";
import { AGENCY_AMOUNT, AGENCY_CURRENCY } from "@/lib/agency-billing";
import { razorpayRequest } from "@/lib/razorpay-server";

export const dynamic = "force-dynamic";
const err=(error:string,status:number)=>NextResponse.json({error},{status});
export async function GET() {
  if (!pilotEnabled()) return NextResponse.json({available:false});
  try {
    const {error}=await supabaseAdmin.from("agency_subscriptions").select("user_id",{head:true,count:"exact"}).limit(1);
    return NextResponse.json({available:!error});
  } catch {return NextResponse.json({available:false});}
}
export async function POST(req:Request) {
  if(req.headers.get("origin")!==new URL(req.url).origin) return err("Invalid request origin",403);
  const userId=(await getServerSession(authOptions))?.user?.id;
  if(!userId) return err("Sign in first",401);
  const action=(await req.json().catch(()=>({}))).action;
  if(action!=="start" && action!=="status") return err("Invalid action",400);
  if(action==="start"&&!pilotEnabled()) return err("Pilot checkout is not available yet",503);
  try {
    const {data:row,error:readError}=await supabaseAdmin.from("agency_subscriptions").select("*").eq("user_id",userId).maybeSingle();
    if(readError) return err("Checkout unavailable",503);
    if(action==="status") return NextResponse.json({status:row?.plan_id===PILOT_PLAN?row.status:row?"existing_subscription":"none",paidUntil:row?.paid_until??null});
    if(row) {
      if(row.plan_id===PILOT_PLAN && row.status==="pilot_created" && /^plink_[A-Za-z0-9]+$/.test(row.subscription_id??"")) {
        const link=await razorpayRequest("/payment_links/"+row.subscription_id);
        if(validPilotLink(link,userId) && link.id===row.subscription_id && link.status==="created") return NextResponse.json({url:link.short_url});
        if(link.status==="paid") return err("Payment received; access confirmation is pending. Please refresh or contact support.",409);
      }
      return err("An existing checkout or paid access is associated with this account. Contact support.",409);
    }
    const {data:user,error:userError}=await supabaseAdmin.from("users").select("plan,plan_expires_at").eq("id",userId).single();
    if(userError||!user) return err("Account access could not be verified",503);
    if(effectivePlan(user)!=="free") return err("You already have paid access",409);
    const {error:reserveError}=await supabaseAdmin.from("agency_subscriptions").insert({user_id:userId,plan_id:PILOT_PLAN,status:"pilot_creating"});
    if(reserveError) return err("Checkout is already being prepared; contact support if this persists.",409);
    // Reservation is intentionally retained if a provider timeout is ambiguous.
    const link=await razorpayRequest("/payment_links",{
      amount:AGENCY_AMOUNT,currency:AGENCY_CURRENCY,accept_partial:false,
      description:"RankyPulse Agency Pro: 30 days, no automatic renewal",
      notes:{website:"rankypulse.com",offer:PILOT_OFFER,user_id:userId},
      notify:{sms:false,email:false},reminder_enable:false,
      callback_url:"https://rankypulse.com/pricing",callback_method:"get"
    });
    if(!validPilotLink(link,userId)||link.status!=="created") return err("Could not verify the payment link. Contact support.",502);
    // The existing table stores provider IDs; pilot rows use plink_ rather than sub_.
    const {error:saveError}=await supabaseAdmin.from("agency_subscriptions").update({subscription_id:link.id,checkout_url:link.short_url,status:"pilot_created"}).eq("user_id",userId).eq("plan_id",PILOT_PLAN);
    if(saveError) return err("Checkout could not be saved. Contact support.",503);
    return NextResponse.json({url:link.short_url});
  } catch { return err("Payment provider unavailable. Contact support before trying again.",503); }
}
