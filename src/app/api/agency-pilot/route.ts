import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase";
import { effectivePlan } from "@/lib/plan-access";
import { pilotEnabled, PILOT_PLAN, PILOT_OFFER, validPilotLink, pilotCustomer } from "@/lib/agency-pilot-billing";
import { AGENCY_AMOUNT, AGENCY_CURRENCY } from "@/lib/agency-billing";
import { razorpayRequest } from "@/lib/razorpay-server";

export const dynamic = "force-dynamic";
const err=(error:string,status:number)=>NextResponse.json({error},{status});
export async function GET() {
  try {
    const session=process.env.RANKYPULSE_AGENCY_PILOT_QA_USER_ID ? await getServerSession(authOptions) : null;
    if (!pilotEnabled(session?.user?.id)) return NextResponse.json({available:false});
    const {error}=await supabaseAdmin.from("agency_subscriptions").select("user_id",{head:true,count:"exact"}).limit(1);
    return NextResponse.json({available:!error});
  } catch {return NextResponse.json({available:false});}
}
export async function POST(req:Request) {
  if(req.headers.get("origin")!==new URL(req.url).origin) return err("Invalid request origin",403);
  const session=await getServerSession(authOptions);
  const userId=session?.user?.id;
  if(!userId) return err("Sign in first",401);
  const input=await req.json().catch(()=>({}));
  const action=input.action;
  if(action!=="start" && action!=="status") return err("Invalid action",400);
  if(action==="start"&&!pilotEnabled(userId)) return err("Pilot checkout is not available yet",503);
  try {
    const {data:row,error:readError}=await supabaseAdmin.from("agency_subscriptions").select("*").eq("user_id",userId).maybeSingle();
    if(readError) return err("Checkout unavailable",503);
    if(action==="status") return NextResponse.json({status:row?.plan_id===PILOT_PLAN?row.status:row?"existing_subscription":"none",paidUntil:row?.paid_until??null});
    if(row) {
      if(row.plan_id===PILOT_PLAN && row.status==="pilot_created" && /^plink_[A-Za-z0-9]+$/.test(row.subscription_id??"")) {
        const link=await razorpayRequest("/payment_links/"+row.subscription_id,undefined,"agency-pilot");
        if(validPilotLink(link,userId) && link.id===row.subscription_id && link.status==="created") return NextResponse.json({url:link.short_url});
        if(link.status==="paid") return err("Payment received; access confirmation is pending. Please refresh or contact support.",409);
      }
      return err("An existing checkout or paid access is associated with this account. Contact support.",409);
    }
    const customer=pilotCustomer(session.user.email,input.contact);
    if(!customer) return err("Enter a valid international phone number with country code and use an account with a valid email.",400);
    const {data:user,error:userError}=await supabaseAdmin.from("users").select("plan,plan_expires_at").eq("id",userId).single();
    if(userError||!user) return err("Account access could not be verified",503);
    if(effectivePlan(user)!=="free") return err("You already have paid access",409);
    const {error:reserveError}=await supabaseAdmin.from("agency_subscriptions").insert({user_id:userId,plan_id:PILOT_PLAN,status:"pilot_creating"});
    if(reserveError) return err("Checkout is already being prepared; contact support if this persists.",409);
    // Reservation is intentionally retained if a provider timeout is ambiguous.
    const link=await razorpayRequest("/payment_links",{
      amount:AGENCY_AMOUNT,currency:AGENCY_CURRENCY,accept_partial:false,
      description:"RankyPulse Agency Pro: 30 days, no automatic renewal",
      customer,reference_id:"RP-"+userId.replace(/-/g,""),
      notes:{website:"rankypulse.com",offer:PILOT_OFFER,user_id:userId},
      notify:{sms:false,email:false},reminder_enable:false,
      callback_url:"https://rankypulse.com/pricing",callback_method:"get"
    },"agency-pilot");
    if(!validPilotLink(link,userId)||link.status!=="created") return err("Could not verify the payment link. Contact support.",502);
    // The existing table stores provider IDs; pilot rows use plink_ rather than sub_.
    const {error:saveError}=await supabaseAdmin.from("agency_subscriptions").update({subscription_id:link.id,checkout_url:link.short_url,status:"pilot_created"}).eq("user_id",userId).eq("plan_id",PILOT_PLAN);
    if(saveError) return err("Checkout could not be saved. Contact support.",503);
    return NextResponse.json({url:link.short_url});
  } catch (error) {
    // The provider helper records only sanitized HTTP metadata, never customer details.
    console.warn("[Agency pilot] Checkout blocked; reservation retained",error instanceof Error ? error.name : "unknown");
    return err("Payment provider unavailable. Contact support before trying again.",503);
  }
}
