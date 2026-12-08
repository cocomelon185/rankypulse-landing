/* eslint-disable @typescript-eslint/no-unused-vars */

import { NextResponse } from "next/server";
import { Resend } from "resend";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Resend from address. Use RESEND_FROM when domain is verified, otherwise Resend sandbox. */
const DEFAULT_FROM = "RankyPulse <onboarding@resend.dev>";

type EmailIssue = { title: string; severity: string; eta?: string };

function buildHtmlBody(opts: {
  siteUrl: string;
  reportUrl: string;
  summary?: { score?: number; current?: number; potential?: number };
  issues?: EmailIssue[];
}) {
  const { siteUrl, reportUrl, summary, issues } = opts;
  const rawScore = summary?.score ?? summary?.current;
  const score = typeof rawScore === "number" && Number.isFinite(rawScore) ? rawScore : null;
  const primaryCtaHtml = `
    <p style="margin:20px 0"><a href="${escapeHtml(reportUrl)}">Open your report</a></p>`;

  const issuesListHtml =
    Array.isArray(issues) && issues.some((issue) => typeof issue?.title === "string")
      ? `
  <div style="margin:24px 0;padding-top:20px;border-top:1px solid #e5e7eb;">
    <p style="margin:0 0 12px;font-size:0.875rem;font-weight:600;color:#374151;">Issue breakdown</p>
    <ul style="margin:0;padding-left:20px;color:#4b5563;font-size:0.875rem;line-height:1.6;">
      ${issues.filter((i) => typeof i?.title === "string").slice(0, 10).map((i) => `<li>${escapeHtml(i.title.slice(0, 200))}</li>`).join("")}
    </ul>
  </div>`
      : "";

  const scoreSummaryHtml =
    score != null
      ? `<p style="margin:16px 0;color:#374151;">Score: <strong>${score}</strong></p>`
      : "";

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Your RankyPulse SEO Audit Report</title>
</head>
<body style="font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#1B2559;">
  <h1 style="font-size:1.5rem;margin:0 0 16px;">Your RankyPulse SEO Audit Report</h1>
  <p style="margin:0 0 16px;color:#4b5563;">Open your audit to review its scope and findings.</p>
  <p style="margin:16px 0;color:#374151;">Site: <strong>${escapeHtml(siteUrl)}</strong></p>
  ${scoreSummaryHtml}
  ${primaryCtaHtml}
  ${issuesListHtml}
  <p style="margin:32px 0 0;font-size:0.75rem;color:#9ca3af;">— RankyPulse</p>
</body>
</html>
`.trim();
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    let reportUrl: URL;
    try {
      reportUrl = new URL(body?.reportUrl);
      const currentOrigin = new URL(req.url).origin;
      if (reportUrl.username || reportUrl.password ||
          !["https://rankypulse.com", currentOrigin].includes(reportUrl.origin) ||
          !/^\/(report\/[^/]+|audit\/results(?:\/[^/]+)?|audits\/[^/]+\/overview)\/?$/.test(reportUrl.pathname)) {
        throw new Error("Invalid report URL");
      }
    } catch {
      return NextResponse.json({ success: false, error: "Invalid RankyPulse report URL" }, { status: 400 });
    }
    let siteUrl = typeof body?.siteUrl === "string" ? body.siteUrl.trim().slice(0, 512) : "";
    const summary = body?.summary as
      | { score?: number; current?: number; potential?: number }
      | undefined;
    const issues = body?.issues as
      | Array<{ title: string; severity: string; eta?: string }>
      | undefined;

    if (!email || !EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { success: false, error: "Invalid email address" },
        { status: 400 }
      );
    }

    if (!siteUrl) siteUrl = reportUrl.searchParams.get("url") || reportUrl.href;

    const apiKey = process.env["RESEND_API_KEY"];
    const fromAddress = process.env.RESEND_FROM || DEFAULT_FROM;

    if (!apiKey) {
      return NextResponse.json(
        { success: false, error: "Email not configured" },
        { status: 500 }
      );
    }

    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from: fromAddress,
      to: [email],
      subject: "Your RankyPulse SEO Audit Report",
      html: buildHtmlBody({ siteUrl, reportUrl: reportUrl.href, summary, issues }),
    });

    if (error || !data?.id) {
      return NextResponse.json(
        { success: false, error: "The email provider could not accept this report. Try again." },
        { status: 502 }
      );
    }

    return NextResponse.json(
      { success: true, status: "accepted", emailId: data.id },
      { status: 202 }
    );
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Invalid request" },
      { status: 400 }
    );
  }
}
