import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase";
import { effectivePlan } from "@/lib/plan-access";
import { agencyPlanId, validAgencyPlan, validCheckoutUrl, AGENCY_CYCLES } from "@/lib/agency-billing";
import { razorpayRequest } from "@/lib/razorpay-server";

export const dynamic = "force-dynamic";
const err = (message: string, status: number) => NextResponse.json({ error: message },{status});
export async function GET() {
  const plan = agencyPlanId();
  if (!plan) return NextResponse.json({ available:false });
  try {
    const { error } = await supabaseAdmin.from("agency_subscriptions").select("user_id",{head:true,count:"exact"}).limit(1);
    if (error) return NextResponse.json({ available:false });
    const configured = await razorpayRequest("/plans/"+plan);
    return NextResponse.json({ available:validAgencyPlan(configured,plan) });
  } catch { return NextResponse.json({ available:false }); }
}
export async function POST(req: Request) {
  // Prevent cross-origin form or fetch requests that might create subscriptions.
  if (req.headers.get("origin") !== new URL(req.url).origin) return err("Invalid request origin",403);
  const session=await getServerSession(authOptions);
  const userId=session?.user?.id;
  if(!userId) return err("Sign in first",401);
  const plan=agencyPlanId();
  const action=(await req.json().catch(()=>({}))).action;
  if(action!=="start" && action!=="cancel" && action!=="status") return err("Invalid action",400);
  if(action==="start" && !plan) return err("Subscription checkout is not available yet",503);
  try {
    const {data: existing,error: readError}=await supabaseAdmin.from("agency_subscriptions").select("*").eq("user_id",userId).maybeSingle();
    if(readError) return err("Checkout setup unavailable",503);
    if(action==="status") return NextResponse.json({status:existing?.status??"none",paidUntil:existing?.paid_until??null});
    if(existing?.plan_id === "pilot_one_time_30d") return err("This is a non-renewing pilot, not a subscription",409);
    if(action==="cancel") {
      if(!existing?.subscription_id) return err("No subscription found",404);
      const remote=await razorpayRequest("/subscriptions/"+existing.subscription_id);
      if(remote.status!=="cancelled" && remote.status!=="completed") {
        await razorpayRequest("/subscriptions/"+existing.subscription_id+"/cancel",{cancel_at_cycle_end:["active","authenticated","pending","halted"].includes(remote.status)});
      }
      const {error}=await supabaseAdmin.from("agency_subscriptions").update({status:"cancellation_requested"}).eq("user_id",userId);
      if(error) return err("Cancellation requested; contact support to confirm",503);
      return NextResponse.json({status:"cancellation_requested",paidUntil:existing.paid_until});
    }
    if(existing) {
      if(existing.status==="created" && validCheckoutUrl(existing.checkout_url)) {
        const remote=await razorpayRequest("/subscriptions/"+existing.subscription_id);
        if(remote.status==="created") return NextResponse.json({url:existing.checkout_url});
      }
      return err("A subscription checkout already exists. Manage or contact support for this account.",409);
    }
    if(!plan) return err("Checkout unavailable",503);
    const {data:user,error:userError}=await supabaseAdmin.from("users").select("plan,plan_expires_at").eq("id",userId).single();
    if(userError || !user) return err("Account access could not be verified",503);
    if(effectivePlan(user)!=="free") return err("You already have paid access. Wait until that access expires or contact support.",409);
    const providerPlan=await razorpayRequest("/plans/"+plan);
    if(!validAgencyPlan(providerPlan,plan)) return err("Subscription pricing could not be verified",503);
    // Unique reservation prevents simultaneous requests from creating duplicate mandates.
    const {error: reserveError}=await supabaseAdmin.from("agency_subscriptions").insert({user_id:userId,plan_id:plan,status:"creating"});
    if(reserveError) return err("A checkout is already being prepared. Contact support if this persists.",409);
    // A timeout can be ambiguous. Keep the reservation; never retry blindly.
    const remote=await razorpayRequest("/subscriptions",{
      plan_id:plan,total_count:AGENCY_CYCLES,quantity:1,customer_notify:0,
      notes:{website:"rankypulse.com",offer:"agency_pro",user_id:userId}
    });
    if(!/^sub_[A-Za-z0-9]+$/.test(remote.id??"") || !validCheckoutUrl(remote.short_url)) return err("Could not verify checkout. Contact support.",502);
    const {error: saveError}=await supabaseAdmin.from("agency_subscriptions").update({
      subscription_id:remote.id,checkout_url:remote.short_url,status:"created"
    }).eq("user_id",userId);
    if(saveError) return err("Checkout could not be saved. Contact support.",503);
    return NextResponse.json({url:remote.short_url});
  } catch { return err("Payment provider unavailable. Contact support before attempting another checkout.",503); }
}
