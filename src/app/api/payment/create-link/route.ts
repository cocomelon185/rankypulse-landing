import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

// Plan pricing (in paise for INR, cents for USD)
const PLAN_CONFIG: Record<
  string,
  { amount: number; currency: string; description: string }
> = {
  starter_inr_monthly: { amount: 99900, currency: "INR", description: "RankyPulse Starter – Monthly" },
  starter_inr_annual:  { amount: 799 * 12 * 100, currency: "INR", description: "RankyPulse Starter – Annual" },
  pro_inr_monthly:     { amount: 260000, currency: "INR", description: "RankyPulse Pro – Monthly" },
  pro_inr_annual:      { amount: 2080 * 12 * 100, currency: "INR", description: "RankyPulse Pro – Annual" },
  starter_usd_monthly: { amount: 900, currency: "USD", description: "RankyPulse Starter – Monthly" },
  starter_usd_annual:  { amount: 7 * 12 * 100, currency: "USD", description: "RankyPulse Starter – Annual" },
  pro_usd_monthly:     { amount: 2900, currency: "USD", description: "RankyPulse Pro – Monthly" },
  pro_usd_annual:      { amount: 23 * 12 * 100, currency: "USD", description: "RankyPulse Pro – Annual" },
};

/**
 * POST /api/payment/create-link
 * Creates a Razorpay payment link server-side with the user_id embedded in notes.
 * This allows the webhook to identify which user paid.
 */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { planSlug, currency, billing } = (await req.json().catch(() => null)) ?? {};
  if (!["starter", "pro"].includes(planSlug) || !["USD", "INR"].includes(currency) || !["monthly", "annual"].includes(billing)) {
    return NextResponse.json({ error: "Invalid plan configuration" }, { status: 400 });
  }
  const key = `${planSlug}_${(currency as string).toLowerCase()}_${billing}`;
  const config = PLAN_CONFIG[key];

  if (!config) {
    return NextResponse.json({ error: "Invalid plan configuration" }, { status: 400 });
  }

  const razorpayKeyId = process.env.RAZORPAY_KEY_ID;
  const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!razorpayKeyId || !razorpayKeySecret) {
    // Fallback to pre-created payment links if Razorpay API keys not configured
    return NextResponse.json({ error: "Payment not configured" }, { status: 503 });
  }

  const credentials = Buffer.from(`${razorpayKeyId}:${razorpayKeySecret}`).toString("base64");

  const reference = crypto.randomUUID();
  const { error: checkoutError } = await supabaseAdmin.from("billing_checkouts").insert({
    id: reference,
    user_id: session.user.id,
    plan: planSlug,
    amount: config.amount,
    currency: config.currency,
    access_days: billing === "annual" ? 366 : 31,
  });
  if (checkoutError) return NextResponse.json({ error: "Checkout unavailable" }, { status: 503 });

  const callbackUrl = new URL("/payment/success", process.env.NEXT_PUBLIC_APP_URL || "https://rankypulse.com");
  callbackUrl.searchParams.set("reference", reference);

  const body = {
    amount: config.amount,
    currency: config.currency,
    description: config.description,
    reference_id: reference,
    accept_partial: false,
    callback_url: callbackUrl.href,
    callback_method: "get",
  };

  const response = await fetch("https://api.razorpay.com/v1/payment_links", {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12_000),
  }).catch(() => null);

  if (!response?.ok) {
    return NextResponse.json({ error: "Failed to create payment link" }, { status: 502 });
  }

  const data = await response.json();
  if (typeof data.id !== "string" || !/^plink_[a-z\d]+$/i.test(data.id) ||
      typeof data.short_url !== "string" || !data.short_url.startsWith("https://")) {
    return NextResponse.json({ error: "Razorpay did not return a payment link" }, { status: 502 });
  }
  const { error: linkError } = await supabaseAdmin.from("billing_checkouts")
    .update({ provider_link_id: data.id }).eq("id", reference);
  if (linkError) return NextResponse.json({ error: "Could not save the payment link" }, { status: 503 });
  return NextResponse.json({ url: data.short_url });
}
