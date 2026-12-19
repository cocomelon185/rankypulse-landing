import { AGENCY_AMOUNT, AGENCY_CURRENCY, validCheckoutUrl } from "./agency-billing";
export const PILOT_PLAN = "pilot_one_time_30d";
export const PILOT_OFFER = "agency_pilot_30d";
export function pilotEnabled(accountId?: string | null) {
  const qaId=process.env.RANKYPULSE_AGENCY_PILOT_QA_USER_ID?.trim();
  const permitted=process.env.RANKYPULSE_AGENCY_PILOT_ENABLED === "true" ||
    (!!qaId && !!accountId && qaId===accountId);
  return permitted &&
    process.env.RANKYPULSE_AGENCY_CHECKOUT_ENABLED !== "true" &&
    !!process.env.RANKYPULSE_AGENCY_RAZORPAY_KEY_ID?.startsWith("rzp_live_") &&
    !!process.env.RANKYPULSE_AGENCY_RAZORPAY_KEY_SECRET && !!process.env.RAZORPAY_WEBHOOK_SECRET;
}
// Customer details required by the USD payment-link form. Do not store or log them.
export function pilotCustomer(email: unknown, contact: unknown) {
  if (typeof email !== "string" || typeof contact !== "string") return null;
  const address=email.trim(), phone=contact.trim().replace(/[\s()-]/g,"");
  if(address.length>254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) || !/^\+[1-9]\d{6,14}$/.test(phone)) return null;
  return {email:address,contact:phone};
}
export function validPilotLink(link: any, userId: string) {
  return /^plink_[A-Za-z0-9]+$/.test(link?.id ?? "") &&
    link.amount === AGENCY_AMOUNT && link.currency === AGENCY_CURRENCY &&
    link.accept_partial === false && link.notes?.website === "rankypulse.com" &&
    link.notes?.offer === PILOT_OFFER && link.notes?.user_id === userId &&
    validCheckoutUrl(link.short_url);
}
export function paidPilotPeriod(link: any, payment: any, userId: string, now = Date.now()) {
  if (!validPilotLink(link,userId) || link.status !== "paid" ||
      link.amount_paid !== AGENCY_AMOUNT || payment?.status !== "captured" ||
      payment.amount !== AGENCY_AMOUNT || payment.currency !== AGENCY_CURRENCY ||
      !/^pay_[A-Za-z0-9]+$/.test(payment.id ?? "") ||
      !Number.isSafeInteger(payment.created_at) || payment.created_at <= 0 ||
      payment.created_at*1000 > now+300000) return null;
  const start = payment.created_at*1000;
  return {start:new Date(start).toISOString(),end:new Date(start+30*86400000).toISOString()};
}
