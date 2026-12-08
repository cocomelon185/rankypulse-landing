export function parsePaidLink(event: {
  payload?: {
    payment_link?: { entity?: { id?: string; reference_id?: string; status?: string; amount_paid?: number; currency?: string } };
    payment?: { entity?: { id?: string; status?: string; amount?: number; currency?: string } };
  };
}) {
  const link = event.payload?.payment_link?.entity;
  const payment = event.payload?.payment?.entity;
  if (!isCheckoutReference(link?.reference_id) || typeof link?.id !== "string" ||
      typeof payment?.id !== "string" || link.status !== "paid" || payment.status !== "captured" ||
      typeof payment.amount !== "number" || !Number.isSafeInteger(payment.amount) || payment.amount <= 0 ||
      (payment.currency !== "INR" && payment.currency !== "USD") ||
      payment.amount !== link.amount_paid || payment.currency !== link.currency) return null;

  return {
    p_checkout: link.reference_id,
    p_link: link.id,
    p_payment: payment.id,
    p_amount: payment.amount,
    p_currency: payment.currency,
  };
}

export function isCheckoutReference(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}

export function effectivePlan(plan: string | null | undefined, expiresAt?: string | null) {
  const expires = expiresAt ? Date.parse(expiresAt) : null;
  if (expires !== null && (!Number.isFinite(expires) || expires <= Date.now())) return "free";
  return plan === "pro" || plan === "starter" ? plan : "free";
}

