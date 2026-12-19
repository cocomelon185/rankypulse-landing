import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { createHmac } from 'node:crypto';
import { NextRequest } from 'next/server';
const mock = vi.hoisted(() => ({ session: vi.fn(), provider: vi.fn(), from: vi.fn(), rpc: vi.fn() }));
vi.mock('next-auth', () => ({getServerSession: mock.session}));
vi.mock('@/lib/auth', () => ({authOptions:{}}));
vi.mock('@/lib/supabase', () => ({supabaseAdmin:{from:mock.from,rpc:mock.rpc}}));
vi.mock('@/lib/razorpay-server', () => ({razorpayRequest:mock.provider}));
import {GET, POST as checkout} from '@/app/api/agency-subscription/route';
import {POST as webhook} from '@/app/api/webhooks/razorpay/route';
const plan='plan_sandboxQA', subscription='sub_sandboxQA', user='c1fa233c-5038-4a43-9b8e-6dcaca2c935e';
const endpoint='https://rankypulse.com/api/agency-subscription';
const secret='isolated-local-test-secret';
const planEntity={id:plan,period:'monthly',interval:1,item:{amount:3900,currency:'USD'}};
const checkoutUrl='https://rzp.io/i/sandboxQA';
const periodStart=Date.parse('2027-01-01')/1000, periodEnd=Date.parse('2027-02-01')/1000;
function charge(start=periodStart,end=periodEnd){return {event:'subscription.charged',payload:{subscription:{entity:{id:subscription,plan_id:plan,notes:{website:'rankypulse.com',offer:'agency_pro',user_id:user},current_start:start,current_end:end}},payment:{entity:{id:'pay_sandboxQA',status:'captured',amount:3900,currency:'USD'}}}};}
function request(action:string, origin='https://rankypulse.com'){return new Request(endpoint,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({action})});}
function notification(event:unknown, sign=true){const raw=JSON.stringify(event);return new NextRequest('https://rankypulse.com/api/webhooks/razorpay',{method:'POST',body:raw,headers:{'x-razorpay-signature':sign?createHmac('sha256',secret).update(raw).digest('hex'):'f'.repeat(64)}});}
let row:any=null; let account:any; let remoteStatus:string;
beforeEach(()=>{
 vi.resetAllMocks();vi.stubEnv('RANKYPULSE_AGENCY_CHECKOUT_ENABLED','true');vi.stubEnv('RAZORPAY_AGENCY_PLAN_ID',plan);vi.stubEnv('RAZORPAY_WEBHOOK_SECRET',secret);
 row=null;account={id:user,plan:'free',plan_expires_at:null};remoteStatus='created';
 mock.session.mockResolvedValue({user:{id:user}});
 mock.from.mockImplementation((table:string)=>({
  select:()=>({limit:async()=>({error:null}),eq:()=>({maybeSingle:async()=>({data:table==='agency_subscriptions'?row:null,error:null}),single:async()=>({data:account,error:null})})}),
  insert:async(v:any)=>{if(row)return {error:{code:'23505'}};row={...v};return {error:null};},
  update:(v:any)=>({eq:async()=>{row={...row,...v};return {error:null};}})
 }));
 mock.provider.mockImplementation(async(path:string,body:any)=>{if(path==='/plans/'+plan)return planEntity;if(path==='/subscriptions'){expect(body.plan_id).toBe(plan);expect(body.notes.user_id).toBe(user);return {id:subscription,short_url:checkoutUrl};}if(path.endsWith('/cancel'))return {status:'cancelled'};if(path==='/subscriptions/'+subscription)return {status:remoteStatus};throw Error('Unexpected mocked API path');});
 mock.rpc.mockImplementation(async(name:string,p:any)=>{expect(name).toBe('grant_agency_period');if(row?.subscription_id!==p.p_subscription||row.user_id!==p.p_user)return {data:false};row.paid_until=[row.paid_until??'',p.p_end].sort().at(-1);if(row.status!=='cancellation_requested')row.status='paid';account.plan='pro';account.plan_expires_at=row.paid_until;return {data:true};});
});
afterEach(()=>vi.unstubAllEnvs());
describe('subscription API and signed webhook flow (isolated provider/database mocks)',()=>{
 it('blocks checkout until enabled and rejects anonymous/cross-origin requests',async()=>{vi.stubEnv('RANKYPULSE_AGENCY_CHECKOUT_ENABLED','false');expect(await (await GET()).json()).toEqual({available:false});expect((await checkout(request('start'))).status).toBe(503);expect((await checkout(request('start','https://other.example'))).status).toBe(403);mock.session.mockResolvedValue(null);expect((await checkout(request('start'))).status).toBe(401);expect(mock.provider).not.toHaveBeenCalled();});
 it('creates a single checkout and reuses it, with no Pro access before payment',async()=>{expect(await (await GET()).json()).toEqual({available:true});expect(await (await checkout(request('start'))).json()).toEqual({url:checkoutUrl});expect(await (await checkout(request('start'))).json()).toEqual({url:checkoutUrl});expect(mock.provider.mock.calls.filter(c=>c[0]==='/subscriptions')).toHaveLength(1);expect(account.plan).toBe('free');});
 it('grants Pro on initial signed captured payment, extends on renewal, ignores duplicate and failed event, preserves access on cancellation',async()=>{await checkout(request('start'));expect((await webhook(notification(charge()))).status).toBe(200);expect(account.plan).toBe('pro');const second=charge(periodEnd,Date.parse('2027-03-01')/1000);second.payload.payment.entity.id='pay_next';expect((await webhook(notification(second))).status).toBe(200);const expiry=account.plan_expires_at;expect(expiry).toBe('2027-03-01T00:00:00.000Z');await webhook(notification(charge()));await webhook(notification({...second,event:'subscription.pending'}));expect(account.plan_expires_at).toBe(expiry);remoteStatus='active';expect((await checkout(request('cancel'))).status).toBe(200);expect(mock.provider).toHaveBeenCalledWith('/subscriptions/'+subscription+'/cancel',{cancel_at_cycle_end:true});expect(await (await checkout(request('status'))).json()).toEqual({status:'cancellation_requested',paidUntil:expiry});expect(account.plan_expires_at).toBe(expiry);});
 it('rejects forged, incorrect amount, wrong linked user and unlinked subscription',async()=>{await checkout(request('start'));expect((await webhook(notification(charge(),false))).status).toBe(401);let wrong=charge();wrong.payload.payment.entity.amount=1;expect((await webhook(notification(wrong))).status).toBe(400);wrong=charge();wrong.payload.subscription.entity.notes.user_id='another';expect((await webhook(notification(wrong))).status).toBe(400);row=null;expect((await webhook(notification(charge()))).status).toBe(503);expect(mock.rpc).not.toHaveBeenCalled();expect(account.plan).toBe('free');});
 it('fails closed when provider amount mismatches',async()=>{mock.provider.mockResolvedValue({...planEntity,item:{amount:1,currency:'USD'}});expect(await (await GET()).json()).toEqual({available:false});expect((await checkout(request('start'))).status).toBe(503);expect(row).toBeNull();});
});
