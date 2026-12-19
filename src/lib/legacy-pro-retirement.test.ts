import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
vi.mock("next-auth",()=>({getServerSession:vi.fn(async()=>({user:{id:"qa",email:"qa@example.com"}}))}));
vi.mock("@/lib/auth",()=>({authOptions:{}}));
vi.mock("@/lib/rate-limit",()=>({rateLimit:()=>({ok:true}),getRateLimitKey:()=>"qa"}));
import { POST as order } from "@/app/api/razorpay/order/route";
import { POST as link } from "@/app/api/payment/create-link/route";
afterEach(()=>vi.unstubAllGlobals());
describe("retired Pro pass",()=>{
  for(const billing of ["monthly","annual"]) for(const currency of ["USD","INR"]) {
    it(`rejects ${billing} ${currency} Pro orders and payment links before calling Razorpay`,async()=>{
      const fetchMock=vi.fn();vi.stubGlobal("fetch",fetchMock);
      const req=(path:string,body:object)=>new NextRequest("https://rankypulse.com/"+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      expect((await order(req("api/razorpay/order",{plan:"pro",billing,currency}))).status).toBe(400);
      expect((await link(req("api/payment/create-link",{planSlug:"pro",billing,currency}))).status).toBe(400);
      expect(fetchMock).not.toHaveBeenCalled();
    });
  }
});
