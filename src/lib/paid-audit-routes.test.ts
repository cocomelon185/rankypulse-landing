import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST as start } from "@/app/api/crawl/full/start/route";
import { GET as next } from "@/app/api/crawl/full/next/route";
import { POST as email } from "@/app/api/email-report/route";

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  from: vi.fn(),
  send: vi.fn(),
}));
vi.mock("next-auth", () => ({ getServerSession: mocks.session }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/supabase", () => ({ supabaseAdmin: { from: mocks.from } }));
vi.mock("resend", () => ({ Resend: class { emails = { send: mocks.send }; } }));

function chain(result: unknown = {}) {
  const query = {
    then: (resolve: (data: unknown) => unknown) => Promise.resolve(result).then(resolve),
    select: vi.fn(() => query),
    limit: vi.fn(() => query),
    order: vi.fn(() => query),
    in: vi.fn(() => query),
    is: vi.fn(() => query),
    neq: vi.fn(() => query),
    eq: vi.fn(() => query),
    single: vi.fn(() => query),
    maybeSingle: vi.fn(() => query),
    insert: vi.fn(() => query),
    upsert: vi.fn(() => query),
    update: vi.fn(() => query),
  };
  return query;
}

const startRequest = () => new NextRequest("https://rankypulse.com/api/crawl/full/start", {
  method: "POST", body: JSON.stringify({ domain: "example.com", plan: "free" }),
});
const nextRequest = () => new NextRequest("https://rankypulse.com/api/crawl/full/next?job_id=crawl-1");
const emailRequest = (reportUrl = "https://rankypulse.com/report/example.com") =>
  new Request("https://rankypulse.com/api/email-report", {
    method: "POST", body: JSON.stringify({ email: "delivered@resend.dev", reportUrl }),
  });

beforeEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("paid crawl routes", () => {
  it("requires an authenticated session", async () => {
    expect((await start(startRequest())).status).toBe(401);
    expect((await next(nextRequest())).status).toBe(401);
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("uses the authenticated subscriber’s database plan and reports queue initialization failures", async () => {
    mocks.session.mockResolvedValue({ user: { id: "paid-user" } });
    const plan = chain({ data: { plan: "pro" } });
    const job = chain({ data: { id: "crawl-1" } });
    const queue = chain({ error: { message: "Queue write failed" } });
    const failed = chain();
    mocks.from.mockReturnValueOnce(plan).mockReturnValueOnce(job).mockReturnValueOnce(queue).mockReturnValueOnce(failed);
    expect((await start(startRequest())).status).toBe(503);
    expect(plan.eq).toHaveBeenCalledWith("id", "paid-user");
    expect(job.insert).toHaveBeenCalledWith(expect.objectContaining({ pages_limit: 1000 }));
    expect(failed.update).toHaveBeenCalledWith({ status: "failed" });
  });

  it("does not read another account's job or run a second active step", async () => {
    mocks.session.mockResolvedValue({ user: { id: "paid-user" } });
    const missing = chain({ data: null });
    mocks.from.mockReturnValueOnce(missing);
    expect((await next(nextRequest())).status).toBe(404);
    expect(missing.eq).toHaveBeenCalledWith("user_id", "paid-user");

    mocks.from.mockReturnValueOnce(chain({
      data: { status: "crawling", current_url: "https://example.com", last_heartbeat_at: new Date().toISOString() },
    }));
    expect(await (await next(nextRequest())).json()).toEqual({ busy: true, done: false });
    expect(mocks.from).toHaveBeenCalledTimes(2);
  });

  it("records a real HTTP failure before advancing the authenticated crawl", async () => {
    mocks.session.mockResolvedValue({ user: { id: "paid-user" } });
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 404 })));
    const claim = chain({ data: { id: "crawl-1" } });
    const page = chain();
    const queue = chain();
    const progress = chain();
    const release = chain();
    mocks.from.mockReturnValueOnce(chain({
      data: { domain: "example.com", status: "crawling", pages_crawled: 0, pages_limit: 1000, current_url: null },
    })).mockReturnValueOnce(chain({ count: 0 }))
      .mockReturnValueOnce(chain({ data: [{ id: 1, url: "https://example.com/missing" }] }))
      .mockReturnValueOnce(claim).mockReturnValueOnce(page).mockReturnValueOnce(queue)
      .mockReturnValueOnce(progress).mockReturnValueOnce(release);

    expect(await (await next(nextRequest())).json()).toMatchObject({ crawled: 1, issuesFound: 1 });
    expect(page.upsert).toHaveBeenCalledWith(expect.objectContaining({
      issues: [expect.objectContaining({ id: "page_not_found", msg: "Page returns HTTP 404" })],
    }), expect.anything());
    expect(queue.update).toHaveBeenCalledWith({ status: "done" });
    expect(release.update).toHaveBeenCalledWith({ current_url: null });
  });

  it("completes an owned crawl with recorded pages", async () => {
    mocks.session.mockResolvedValue({ user: { id: "paid-user" } });
    const completed = chain();
    mocks.from.mockReturnValueOnce(chain({
      data: { domain: "example.com", status: "crawling", pages_crawled: 3, pages_limit: 1000, current_url: null },
    })).mockReturnValueOnce(chain({ count: 3 })).mockReturnValueOnce(chain({ data: [] }))
      .mockReturnValueOnce(chain({ count: 3 })).mockReturnValueOnce(completed).mockReturnValueOnce(chain());

    expect(await (await next(nextRequest())).json()).toMatchObject({ done: true, progress: 100, crawled: 3 });
    expect(completed.update).toHaveBeenCalledWith(expect.objectContaining({ status: "completed" }));
  });
});

describe("report email delivery handoff", () => {
  it("reports provider acceptance and the message ID", async () => {
    vi.stubEnv("RESEND_API_KEY", "test-key");
    mocks.send.mockResolvedValue({ data: { id: "simulated-message" }, error: null });
    const response = await email(emailRequest());
    expect(response.status).toBe(202);
    expect(await response.json()).toMatchObject({ status: "accepted", emailId: "simulated-message" });
    expect(mocks.send).toHaveBeenCalledWith(expect.objectContaining({
      html: expect.stringContaining('href="https://rankypulse.com/report/example.com"'),
    }));
  });

  it("reports provider failure and rejects third-party report links", async () => {
    vi.stubEnv("RESEND_API_KEY", "test-key");
    mocks.send.mockResolvedValue({ data: null, error: { message: "Sending refused" } });
    expect((await email(emailRequest())).status).toBe(502);
    expect((await email(emailRequest("https://example.org/report/example.com"))).status).toBe(400);
    expect(mocks.send).toHaveBeenCalledTimes(1);
  });
});
