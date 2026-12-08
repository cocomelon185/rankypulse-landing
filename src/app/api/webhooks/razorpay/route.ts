import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { parsePaidLink } from "@/lib/paid-link";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
  const raw = await req.text();
  const signature = req.headers.get("x-razorpay-signature") ?? "";
  const digest = createHmac("sha256", secret).update(raw).digest();
  if (!/^[0-9a-f]{64}$/i.test(signature) ||
      !timingSafeEqual(digest, Buffer.from(signature, "hex"))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event;
  try { event = JSON.parse(raw); }
  catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (event?.event !== "payment_link.paid") return NextResponse.json({ received: true });

  const payment = parsePaidLink(event);
  if (!payment) return NextResponse.json({ error: "Invalid paid-link event" }, { status: 400 });
  const { data, error } = await supabaseAdmin.rpc("apply_rankypulse_payment", payment);
  if (error) {
    console.error("Payment processing failed", error.code);
    return NextResponse.json({ error: "Payment processing unavailable" }, { status: 503 });
  }
  if (data === "unknown_checkout") {
    // The merchant account may also deliver events from other products or older links.
    return NextResponse.json({ received: true, matched: false });
  }
  if (data === "mismatch") return NextResponse.json({ error: "Checkout mismatch" }, { status: 409 });
  return NextResponse.json({ received: true });
}
