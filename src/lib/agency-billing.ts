export const AGENCY_AMOUNT = 3900;
export const AGENCY_CURRENCY = "USD";
export const AGENCY_CYCLES = 12;

export function agencyPlanId() {
  const id = process.env.RAZORPAY_AGENCY_PLAN_ID;
  return process.env.RANKYPULSE_AGENCY_CHECKOUT_ENABLED === "true" && id && /^plan_[A-Za-z0-9]+$/.test(id) ? id : null;
}
export function validAgencyPlan(plan: any, planId: string) {
  return plan?.id === planId && plan.period === "monthly" && plan.interval === 1 &&
    plan.item?.amount === AGENCY_AMOUNT && plan.item?.currency === AGENCY_CURRENCY;
}
export function validCheckoutUrl(value: unknown) {
  try {
    const url = new URL(String(value));
    return url.protocol === "https:" && ["rzp.io", "rzp.in", "razorpay.com"].includes(url.hostname);
  } catch { return false; }
}
export function paidAgencyPeriod(sub: any, payment: any, planId: string) {
  if (sub?.plan_id !== planId || sub?.notes?.website !== "rankypulse.com" ||
      sub?.notes?.offer !== "agency_pro" || payment?.status !== "captured" ||
      payment?.amount !== AGENCY_AMOUNT || payment?.currency !== AGENCY_CURRENCY ||
      !/^pay_[A-Za-z0-9]+$/.test(payment?.id ?? "") ||
      !Number.isSafeInteger(sub?.current_start) || !Number.isSafeInteger(sub?.current_end) ||
      sub.current_end <= sub.current_start || sub.current_end-sub.current_start > 32*86400) return null;
  return { start: new Date(sub.current_start*1000).toISOString(), end: new Date(sub.current_end*1000).toISOString() };
}
