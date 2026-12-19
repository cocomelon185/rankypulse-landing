import {beforeEach,afterEach,describe,expect,it,vi} from "vitest";
import {createHmac} from "node:crypto";
import {NextRequest} from "next/server";
const mock=vi.hoisted(()=>({session:vi.fn(),provider:vi.fn(),from:vi.fn(),rpc:vi.fn()}));
vi.mock("next-auth",()=>({getServerSession:mock.session}));
vi.mock("@/lib/auth",()=>({authOptions:{}}));
vi.mock("@/lib/supabase",()=>({supabaseAdmin:{from:mock.from,rpc:mock.rpc}}));
vi.mock("@/lib/razorpay-server",()=>({razorpayRequest:mock.provider}));
import {GET,POST} from "@/app/api/agency-pilot/route";
import {POST as webhook} from "@/app/api/webhooks/razorpay/route";
const user="f0000000-0000-4000-8000-000000000001",secret="mock-secret";
const link={id:"plink_mock",amount:3900,currency:"USD",accept_partial:false,short_url:"https://rzp.io/i/mock",status:"created",amount_paid:0,notes:{website:"rankypulse.com",offer:"agency_pilot_30d",user_id:user}};
const payment={id:"pay_mock",amount:3900,currency:"USD",status:"captured",created_at:Math.floor(Date.now()/1000)};
let row:any,account:any;
function request(action:string,origin="https://rankypulse.com",contact="+1 202 555 0100"){return new Request("https://rankypulse.com/api/agency-pilot",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify({action,contact})});}
function event(patch:any={},signed=true){const raw=JSON.stringify({event:"payment_link.paid",payload:{payment_link:{entity:{...link,status:"paid",amount_paid:3900,...patch}},payment:{entity:payment}}});return new NextRequest("https://rankypulse.com/api/webhooks/razorpay",{method:"POST",body:raw,headers:{"x-razorpay-signature":signed?createHmac("sha256",secret).update(raw).digest("hex"):"f".repeat(64)}});}
beforeEach(()=>{
 vi.resetAllMocks();vi.stubEnv("RANKYPULSE_AGENCY_PILOT_ENABLED","true");vi.stubEnv("RANKYPULSE_AGENCY_CHECKOUT_ENABLED","false");vi.stubEnv("RANKYPULSE_AGENCY_RAZORPAY_KEY_ID","rzp_live_mock");vi.stubEnv("RANKYPULSE_AGENCY_RAZORPAY_KEY_SECRET","mock");vi.stubEnv("RAZORPAY_WEBHOOK_SECRET",secret);
 row=null;account={plan:"free",plan_expires_at:null};
 mock.session.mockResolvedValue({user:{id:user,email:"agency@example.com"}});
 mock.from.mockImplementation(()=>({select:()=>({limit:async()=>({error:null}),eq:(key:string,value:string)=>({maybeSingle:async()=>({data:row?.[key]===value?row:null,error:null}),single:async()=>({data:account,error:null})})}),insert:async(v:any)=>{if(row)return {error:true};row={...v};return {error:null};},update:(v:any)=>({eq:()=>({eq:async()=>{row={...row,...v};return {error:null};}})})}));
 mock.provider.mockImplementation(async(path:string,body:any,scope:string)=>{expect(scope).toBe("agency-pilot");if(path==="/payment_links"){expect(body.amount).toBe(3900);expect(body.currency).toBe("USD");expect(body.accept_partial).toBe(false);expect(body.notes.offer).toBe("agency_pilot_30d");expect(body.customer).toEqual({email:"agency@example.com",contact:"+12025550100"});expect(body.reference_id).toBe("RP-"+user.replace(/-/g,""));expect(body.notify).toEqual({sms:false,email:false});return link;}if(path==="/payment_links/"+link.id)return link;throw Error("Unexpected provider operation");});
 mock.rpc.mockImplementation(async(_name:string,p:any)=>{if(row?.user_id!==p.p_user||row?.subscription_id!==p.p_subscription)return {data:false};row.status="paid";row.paid_until=p.p_end;account={plan:"pro",plan_expires_at:p.p_end};return {data:true};});
});
afterEach(()=>vi.unstubAllEnvs());
describe("one-time pilot checkout (isolated provider/database mocks)",()=>{
 it("blocks until enabled, rejects anonymous and cross-origin requests",async()=>{vi.stubEnv("RANKYPULSE_AGENCY_PILOT_ENABLED","false");expect(await (await GET()).json()).toEqual({available:false});expect((await POST(request("start"))).status).toBe(503);expect((await POST(request("start","https://other.example"))).status).toBe(403);mock.session.mockResolvedValue(null);expect((await POST(request("start"))).status).toBe(401);expect(mock.provider).not.toHaveBeenCalled();});
 it("requires valid customer details before reserving or contacting Razorpay",async()=>{expect((await POST(request("start","https://rankypulse.com","555"))).status).toBe(400);expect(row).toBeNull();expect(mock.provider).not.toHaveBeenCalled();mock.session.mockResolvedValue({user:{id:user,email:null}});expect((await POST(request("start"))).status).toBe(400);expect(row).toBeNull();});
 it("retains the reservation when provider creation is ambiguous",async()=>{mock.provider.mockRejectedValueOnce(new Error("provider unavailable"));expect((await POST(request("start"))).status).toBe(503);expect(row.status).toBe("pilot_creating");expect((await POST(request("start"))).status).toBe(409);expect(mock.provider).toHaveBeenCalledTimes(1);});
 it("creates one payment link, no recurring mandate or access before payment, and reuses link",async()=>{expect(await (await GET()).json()).toEqual({available:true});expect(await (await POST(request("start"))).json()).toEqual({url:link.short_url});expect(await (await POST(request("start"))).json()).toEqual({url:link.short_url});expect(mock.provider.mock.calls.filter(c=>c[0]==="/payment_links")).toHaveLength(1);expect(account.plan).toBe("free");});
 it("grants 30 days only with signed matching capture and does not extend on replay",async()=>{await POST(request("start"));expect((await webhook(event({},false))).status).toBe(401);expect((await webhook(event({amount_paid:1}))).status).toBe(400);expect((await webhook(event({notes:{...link.notes,user_id:"wrong"}}))).status).toBe(400);expect(mock.rpc).not.toHaveBeenCalled();expect((await webhook(event())).status).toBe(200);expect(account.plan).toBe("pro");const expiry=account.plan_expires_at;expect(Date.parse(expiry)-payment.created_at*1000).toBe(30*86400000);expect((await webhook(event())).status).toBe(200);expect(account.plan_expires_at).toBe(expiry);expect((await POST(request("start"))).status).toBe(409);});
});
