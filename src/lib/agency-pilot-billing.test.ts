import {afterEach,describe,expect,it,vi} from "vitest";
import {pilotEnabled,paidPilotPeriod,validPilotLink} from "./agency-pilot-billing";
const link={id:"plink_example",amount:3900,currency:"USD",accept_partial:false,short_url:"https://rzp.io/i/example",status:"paid",amount_paid:3900,notes:{website:"rankypulse.com",offer:"agency_pilot_30d",user_id:"user1"}};
const payment={id:"pay_example",status:"captured",amount:3900,currency:"USD",created_at:1800000000};
const now=1800000000000;
afterEach(()=>vi.unstubAllEnvs());
describe("non-renewing pilot",()=>{
 it("requires its own gate, live credentials, webhook secret, and recurring checkout disabled",()=>{
  vi.stubEnv("RANKYPULSE_AGENCY_PILOT_ENABLED","true");vi.stubEnv("RANKYPULSE_AGENCY_RAZORPAY_KEY_ID","rzp_live_example");vi.stubEnv("RANKYPULSE_AGENCY_RAZORPAY_KEY_SECRET","mock");vi.stubEnv("RAZORPAY_WEBHOOK_SECRET","mock");vi.stubEnv("RANKYPULSE_AGENCY_CHECKOUT_ENABLED","false");expect(pilotEnabled()).toBe(true);
  vi.stubEnv("RANKYPULSE_AGENCY_CHECKOUT_ENABLED","true");expect(pilotEnabled()).toBe(false);vi.stubEnv("RANKYPULSE_AGENCY_CHECKOUT_ENABLED","false");vi.stubEnv("RANKYPULSE_AGENCY_RAZORPAY_KEY_ID","rzp_test_example");expect(pilotEnabled()).toBe(false);
 });
 it("never falls back to shared credentials",()=>{
  vi.stubEnv("RANKYPULSE_AGENCY_PILOT_ENABLED","true");vi.stubEnv("RANKYPULSE_AGENCY_CHECKOUT_ENABLED","false");vi.stubEnv("RAZORPAY_KEY_ID","rzp_live_shared");vi.stubEnv("RAZORPAY_KEY_SECRET","mock");vi.stubEnv("RAZORPAY_WEBHOOK_SECRET","mock");vi.stubEnv("RANKYPULSE_AGENCY_RAZORPAY_KEY_ID","");vi.stubEnv("RANKYPULSE_AGENCY_RAZORPAY_KEY_SECRET","");expect(pilotEnabled()).toBe(false);
 });
 it("permits only an explicitly allowlisted authenticated QA account when public checkout is off",()=>{
  vi.stubEnv("RANKYPULSE_AGENCY_PILOT_ENABLED","false");vi.stubEnv("RANKYPULSE_AGENCY_CHECKOUT_ENABLED","false");
  vi.stubEnv("RANKYPULSE_AGENCY_RAZORPAY_KEY_ID","rzp_live_example");vi.stubEnv("RANKYPULSE_AGENCY_RAZORPAY_KEY_SECRET","mock");vi.stubEnv("RAZORPAY_WEBHOOK_SECRET","mock");vi.stubEnv("RANKYPULSE_AGENCY_PILOT_QA_USER_ID","qa-user-id");
  expect(pilotEnabled()).toBe(false);expect(pilotEnabled("other-user-id")).toBe(false);expect(pilotEnabled("qa-user-id")).toBe(true);
  vi.stubEnv("RANKYPULSE_AGENCY_CHECKOUT_ENABLED","true");expect(pilotEnabled("qa-user-id")).toBe(false);
 });
 it("grants exactly 30 days anchored to the same payment on replay",()=>{
  const period=paidPilotPeriod(link,payment,"user1",now)!;
  expect(Date.parse(period.end)-Date.parse(period.start)).toBe(30*86400000);
  expect(paidPilotPeriod(link,payment,"user1",now+86400000)).toEqual(period);
 });
 it("rejects wrong account, currency, amount, partial payment, unauthorized payment and unsafe URL",()=>{
  expect(paidPilotPeriod(link,payment,"user2",now)).toBeNull();
  expect(paidPilotPeriod({...link,currency:"INR"},payment,"user1",now)).toBeNull();
  expect(paidPilotPeriod(link,{...payment,amount:1},"user1",now)).toBeNull();
  expect(paidPilotPeriod({...link,amount_paid:1},payment,"user1",now)).toBeNull();
  expect(paidPilotPeriod(link,{...payment,status:"authorized"},"user1",now)).toBeNull();
  expect(validPilotLink({...link,short_url:"https://fake.example"},"user1")).toBe(false);
 });
});
