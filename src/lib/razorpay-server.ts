import "server-only";
export async function razorpayRequest(path: string, body?: unknown, credentialScope: "default" | "agency-pilot" = "default") {
  const agency = credentialScope === "agency-pilot";
  const id = agency ? process.env.RANKYPULSE_AGENCY_RAZORPAY_KEY_ID : process.env.RAZORPAY_KEY_ID;
  const secret = agency ? process.env.RANKYPULSE_AGENCY_RAZORPAY_KEY_SECRET : process.env.RAZORPAY_KEY_SECRET;
  if (!id || !secret) throw new Error("Payment configuration unavailable");
  const response = await fetch("https://api.razorpay.com/v1" + path, {
    method: body === undefined ? "GET" : "POST",
    headers: { Authorization: "Basic "+Buffer.from(id+":"+secret).toString("base64"), "Content-Type":"application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    cache:"no-store", signal:AbortSignal.timeout(12000)
  });
  if (!response.ok) {
    // Never log response bodies, request payloads, or authorization headers.
    const detail=await response.json().catch(()=>null);
    const safeToken=(v:unknown)=>typeof v==="string" && /^[a-zA-Z_][a-zA-Z0-9_.-]{0,63}$/.test(v) ? v : undefined;
    console.warn("[Razorpay] Request rejected",{
      operation:path.startsWith("/payment_links")?"payment_links":path.startsWith("/subscriptions")?"subscriptions":"other",
      status:response.status,code:safeToken(detail?.error?.code),field:safeToken(detail?.error?.field),
    });
    throw new Error("Payment provider unavailable ("+response.status+")");
  }
  return response.json();
}
