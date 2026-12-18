import { describe,it,expect } from "vitest";
import { paidAgencyPeriod,validAgencyPlan,validCheckoutUrl } from "./agency-billing";
import {effectivePlan} from "./plan-access";
const plan="plan_a1",sub={id:"sub_a1",plan_id:plan,notes:{website:"rankypulse.com",offer:"agency_pro"},current_start:1700000000,current_end:1702592000};
const payment={id:"pay_a1",amount:3900,currency:"USD",status:"captured"};
describe("agency checkout integrity",()=>{
 it("validates plan amount, interval, currency",()=>{
   expect(validAgencyPlan({id:plan,period:"monthly",interval:1,item:{amount:3900,currency:"USD"}},plan)).toBe(true);
   expect(validAgencyPlan({id:plan,period:"monthly",interval:1,item:{amount:2900,currency:"USD"}},plan)).toBe(false);
 });
 it("rejects wrong currency, incomplete payment, wrong offer, wrong plan and invalid period",()=>{
   expect(paidAgencyPeriod(sub,payment,plan)).not.toBeNull();
   for(const p of [{...payment,currency:"INR"},{...payment,status:"authorized"},{...payment,amount:1}]) expect(paidAgencyPeriod(sub,p,plan)).toBeNull();
   expect(paidAgencyPeriod({...sub,notes:{website:"other.com"}},payment,plan)).toBeNull();
   expect(paidAgencyPeriod(sub,payment,"plan_other")).toBeNull();
   expect(paidAgencyPeriod({...sub,current_end:2000000000},payment,plan)).toBeNull();
 });
 it("only allows provider checkout URLs and expires paid plans",()=>{
   expect(validCheckoutUrl("https://rzp.io/i/abc")).toBe(true);
   expect(validCheckoutUrl("https://rzp.io.attacker.example/i/abc")).toBe(false);
   expect(effectivePlan({plan:"pro",plan_expires_at:"2026-12-17"},Date.parse("2026-12-18"))).toBe("free");
   expect(effectivePlan({plan:"pro",plan_expires_at:"2027-01-01"},Date.parse("2026-12-18"))).toBe("pro");
 });
});
