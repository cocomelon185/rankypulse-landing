import "server-only";
export async function razorpayRequest(path: string, body?: unknown) {
  const id = process.env.RAZORPAY_KEY_ID, secret = process.env.RAZORPAY_KEY_SECRET;
  if (!id || !secret) throw new Error("Payment configuration unavailable");
  const response = await fetch("https://api.razorpay.com/v1" + path, {
    method: body === undefined ? "GET" : "POST",
    headers: { Authorization: "Basic "+Buffer.from(id+":"+secret).toString("base64"), "Content-Type":"application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    cache:"no-store", signal:AbortSignal.timeout(12000)
  });
  if (!response.ok) throw new Error("Payment provider unavailable ("+response.status+")");
  return response.json();
}
