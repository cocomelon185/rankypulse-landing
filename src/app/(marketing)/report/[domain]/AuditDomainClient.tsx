"use client";

import {grade,groups,ledger} from "@/lib/checklist";
import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useScrollToIssue } from "@/hooks/useScrollToIssue";
import { FindingsBoard } from "@/components/audit/v2/FindingsBoard";
import { ActionRoadmap } from "@/components/audit/v2/ActionRoadmap";
import { FullAuditProgress } from "@/components/audit/FullAuditProgress";
import { StickyUpgradeBar } from "@/components/audit/v2/StickyUpgradeBar";
import {
  UnreachableErrorState,
  TimeoutErrorState,
  RateLimitedState,
  GenericErrorState,
} from "@/components/audit/ErrorStates";
import { useAuditStore } from "@/lib/use-audit";
import { useAuth } from "@/hooks/useAuth";
import { incrementAuditsUsed } from "@/lib/billing-store";
import { setActiveAudit } from "@/lib/audit-context";
import { ExportPdfButton } from "@/components/audit/ExportPdfButton";
import type { AuditData, HomepageAuditEvidence } from "@/lib/audit-data";

type ErrorKind = "unreachable" | "rate_limited" | "timeout" | "failed";

function ScanEvidence({ evidence, score, scannedAt, onRefresh }: {
  evidence: HomepageAuditEvidence;
  score: number;
  scannedAt: string;
  onRefresh: () => void;
}) {
  const absent = evidence.htmlComplete ? "Missing" : "Unavailable in partial HTML";
  const rows = [
    ["Fetched URL", evidence.pageUrl],
    ["HTML title", evidence.title || absent],
    ["HTML meta description", evidence.metaDescription || absent],
    ["Declared canonical", evidence.canonical || (evidence.htmlComplete ? "None found in HTML" : absent)],
    ["H1 elements", String(evidence.h1Count)],
    ["Open Graph title", evidence.hasOpenGraphTitle ? "Present" : absent],
    ["JSON-LD script", evidence.hasJsonLd ? "Present" : (evidence.htmlComplete ? "None detected" : absent)],
    ["Robots meta tag", evidence.robots || (evidence.htmlComplete ? "None found in HTML" : absent)],
    ["Mobile lab performance", evidence.performanceScore === null ? "Unavailable" : `${evidence.performanceScore}/100`],
    ["Mobile lab LCP", evidence.labLcpSeconds === null ? "Unavailable" : `${evidence.labLcpSeconds} s`],
    ["Mobile lab CLS", evidence.labCls === null ? "Unavailable" : String(evidence.labCls)],
  ];
  return (
    <section className="audit-card p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-white">Homepage scan results</h2>
          <p className="mt-2 text-sm text-gray-300">
            {evidence.htmlComplete ? <>RankyPulse checklist score <strong>{grade(evidence)}</strong></> : "Partial HTML scan"}
            {" · "}Scanned <time dateTime={scannedAt}>{new Date(scannedAt).toLocaleString()}</time>
          </p>
        </div>
        <button type="button" onClick={onRefresh} className="rounded-lg border border-white/20 px-4 py-2 text-sm text-white">
          Run fresh scan
        </button>
      </div>
      <p className="mt-3 text-sm text-gray-300">
        Covers the fetched homepage HTML and up to five same-origin links.
        Mobile lab measurements are shown when PageSpeed Insights returns them.
        {!evidence.htmlComplete && " The HTML read was incomplete, so missing elements could not be verified."}
      </p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">{groups(evidence).map(g=><div key={g.name} className="rounded-xl border border-white/15 p-4">
 <h3 className="flex flex-wrap justify-between gap-2 font-semibold text-white">{g.name}<span>{g.result}</span></h3>
 {g.items.map(c=><p key={c.label} className="mt-2 flex justify-between gap-3 text-sm text-slate-300">{c.label}<span className={c.loss===null?"text-slate-400":c.loss?"text-amber-300":"text-teal-300"}>{c.loss===null?"Unavailable":c.loss?"−"+c.loss+" pts":"Passed"}</span></p>)}
 </div>)}</div>
 <p className="mt-3 text-sm text-slate-300">Each group has 25 possible points. Unavailable checks are excluded. Editorial suggestions have no penalty. <a href="/audit-methodology" className="underline">Scoring rules</a></p>
 <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="min-w-0 rounded-lg bg-white/5 p-3">
            <dt className="text-sm font-semibold text-white">{label}</dt>
            <dd className="break-words text-sm text-gray-300">{value}</dd>
          </div>
        ))}
      </dl>
      <h3 className="mt-4 text-sm font-semibold text-white">Sampled link responses</h3>
      {evidence.links.length === 0 ? (
        <p className="text-sm text-gray-300">No same-origin links were sampled.</p>
      ) : (
        <ul className="mt-2 space-y-1 break-words text-sm text-gray-300">
          {evidence.links.map(({ url, status }) => (
            <li key={url}>{url} · {status === null ? "Unavailable" : `HTTP ${status}`}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function AuditDomainClient({ domain: rawDomain }: { domain: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const domain = rawDomain
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .toLowerCase()
    .trim();
  const { highlightedId, scrollToIssue } = useScrollToIssue();

  // ── Local loading state — decoupled from Zustand ──
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<ErrorKind | null>(null);

  const controllerRef = useRef<AbortController | null>(null);
  const [resultDomain, setResultDomain] = useState<string | null>(null);

  const setData = useAuditStore((s) => s.setData);
  const auditData = useAuditStore((s) => s.data);
  const setExpandedIssue = useAuditStore((s) => s.setExpandedIssue);
  const { isAuthenticated } = useAuth();
  const isAuthenticatedRef = useRef(isAuthenticated);
  isAuthenticatedRef.current = isAuthenticated;

  // After sign-in return: auto-open the fix that user intended
  const processedCallbackRef = useRef(false);
  useEffect(() => {
    const action = searchParams?.get("action");
    const issueId = searchParams?.get("issueId");
    if (action === "fix" && issueId && !isLoading && !processedCallbackRef.current) {
      processedCallbackRef.current = true;
      setExpandedIssue(issueId);
      scrollToIssue(issueId);
    }
  }, [searchParams, isLoading, setExpandedIssue, scrollToIssue]);

  const runCrawl = useCallback(async (targetDomain: string, fresh = false) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const timeout = setTimeout(() => controller.abort(), 45_000);
    setIsLoading(true);
    setLoadError(null);
    setResultDomain(null);

    try {
      const res = await fetch(`/api/crawl?domain=${encodeURIComponent(targetDomain)}${fresh ? "&fresh=1" : ""}`, {
        signal: controller.signal,
        cache: "no-store",
      });
      const data: AuditData & { error?: string } = await res.json();
      if (controllerRef.current !== controller) return;

      if (res.status === 429 || data.error === "rate_limited") {
        setLoadError("rate_limited");
      } else if (data.error === "unreachable") {
        setLoadError("unreachable");
      } else if (!res.ok || data.error || data.domain !== targetDomain ||
                 !data.evidence?.pageUrl || !Number.isFinite(data.score) || !Array.isArray(data.issues)) {
        setLoadError("failed");
      } else {
        setData(data);
        setActiveAudit("local", targetDomain);
        setResultDomain(targetDomain);
        if (isAuthenticatedRef.current) incrementAuditsUsed();
      }
    } catch {
      if (controllerRef.current === controller) {
        setLoadError(controller.signal.aborted ? "timeout" : "failed");
      }
    } finally {
      clearTimeout(timeout);
      if (controllerRef.current === controller) setIsLoading(false);
    }
  }, [setData]);

  useEffect(() => {
    void runCrawl(domain);
    return () => {
      const controller = controllerRef.current;
      controllerRef.current = null;
      controller?.abort();
    };
  }, [domain, runCrawl]);

  if (isLoading) {
    return (
      <div role="status" className="p-6 text-gray-300">
        Fetching homepage HTML and available scan measurements for {domain}…
      </div>
    );
  }

  // ── Error states ──
  if (loadError === "unreachable") {
    return <UnreachableErrorState domain={domain} />;
  }

  if (loadError === "rate_limited") {
    return <RateLimitedState />;
  }

  if (loadError === "timeout") {
    return (
      <TimeoutErrorState
        domain={domain}
        onRetry={() => void runCrawl(domain, true)}
      />
    );
  }

  if (loadError) {
    return (
      <GenericErrorState
        domain={domain}
        onRetry={() => void runCrawl(domain, true)}
      />
    );
  }

  if (resultDomain !== domain || !auditData.evidence) return null;

  // Render results only after this domain has returned scan evidence.
  return (
    <div className="audit-dark min-h-screen">
      {/* Hidden PDF cover page — off-screen capture target */}

      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <div className="space-y-6">
          {/* Export button row */}
          <div className="flex justify-end">
            {auditData.evidence.htmlComplete && <ExportPdfButton audit={{
              domain, title: "Homepage audit", score: auditData.evidence.breakdown?.complete?auditData.score:-1, scannedAt: auditData.lastScanned,
              scope: "Homepage HTML and a sample of internal links.",
              evidence: [
                ...ledger(auditData.evidence),
                `Fetched URL: ${auditData.evidence.pageUrl}`,
                `Title: ${auditData.evidence.title || "Missing"}`,
                `Meta description: ${auditData.evidence.metaDescription || "Missing"}`,
                `H1 elements: ${auditData.evidence.h1Count}`,
                `Robots meta: ${auditData.evidence.robots || "None found"}`,
                `Open Graph title: ${auditData.evidence.hasOpenGraphTitle ? "Present" : "Missing"}`,
                `JSON-LD: ${auditData.evidence.hasJsonLd ? "Present" : "Missing"}`,
                `Mobile lab performance: ${auditData.evidence.performanceScore ?? "Unavailable"}`,
                `Mobile lab LCP (seconds): ${auditData.evidence.labLcpSeconds ?? "Unavailable"}`,
                `Mobile lab CLS: ${auditData.evidence.labCls ?? "Unavailable"}`,
                `Canonical: ${auditData.evidence.canonical || "None declared"}`,
                ...auditData.evidence.links.map(({ url, status }) => `${url}: ${status ?? "Unavailable"}`),
              ],
              findings: auditData.issues.map((issue) => ({ title: issue.title, detail: issue.description, priority: issue.priority, pages: issue.affectedPages, recommendations: issue.howToFix })),
            }} />}
          </div>
          <div id="pdf-hero">
            <ScanEvidence
              evidence={auditData.evidence}
              score={auditData.score}
              scannedAt={auditData.lastScanned}
              onRefresh={() => void runCrawl(domain, true)}
            />
          </div>

          {auditData.issues.length === 0 && auditData.evidence.htmlComplete && <p className="rounded-xl border border-emerald-500/30 p-4">No issues found in the completed homepage checks. Other pages and unavailable measurements still need review. <a className="underline" href="/app/audit">Explore a full-site audit</a></p>}
          {isAuthenticated && auditData.issues.length > 0 && (
            <div className="flex items-center justify-between rounded-2xl border border-indigo-500/20 bg-indigo-500/5 px-6 py-4">
              <div>
                <p className="font-semibold text-white text-sm">Ready to fix these issues?</p>
                <p className="text-xs text-gray-400 mt-0.5">Go to your issues dashboard to start resolving them one by one.</p>
              </div>
              <button
                onClick={() => router.push("/audits/issues")}
                className="whitespace-nowrap rounded-lg bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-indigo-400"
              >
                Continue Fix →
              </button>
            </div>
          )}

          <div id="pdf-findings"><FindingsBoard highlightedId={highlightedId} /></div>
          <FullAuditProgress domain={domain} />
          <div id="pdf-roadmap"><ActionRoadmap onScrollToIssue={scrollToIssue} /></div>
          <SaveDomainTracker domain={domain} />
          <EmailCaptureBanner domain={domain} />
          <ShareReportBar domain={domain} />
        </div>
      </div>

      <StickyUpgradeBar />
    </div>
  );
}

function SaveDomainTracker({ domain }: { domain: string }) {
  const [status, setStatus] = useState<"idle" | "loading" | "saved" | "error">("idle");
  const { isAuthenticated } = useAuth();

  const handleSave = async () => {
    if (!isAuthenticated) {
      // Redirect to sign-in and return here after
      window.location.href = `/auth/signin?callbackUrl=/report/${domain}`;
      return;
    }

    setStatus("loading");
    try {
      const res = await fetch("/api/save-domain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain }),
      });
      setStatus(res.ok ? "saved" : "error");
    } catch {
      setStatus("error");
    }
  };

  if (status === "saved") {
    return (
      <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-6">
        <p className="font-['DM_Sans'] text-sm text-emerald-400">
          ✓ Domain saved! You&apos;ll receive weekly SEO progress reports for <strong>{domain}</strong>.
        </p>
        <p className="mt-2 font-['DM_Sans'] text-xs text-[var(--text-muted)]">
          Pro includes branded homepage reports and comparisons.{" "}
          <a href="/pricing" className="text-[var(--accent-primary)] hover:underline">
            Upgrade to Pro →
          </a>
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-['DM_Sans'] font-semibold text-[var(--text-primary)]">
            📊 Track weekly SEO progress
          </p>
          <p className="font-['DM_Sans'] text-sm text-[var(--text-secondary)] mt-1">
            Save this domain to your account. We&apos;ll crawl it automatically every Monday and email you a delta report.
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={status === "loading"}
          className="whitespace-nowrap rounded-lg bg-[var(--accents-indigo)] px-5 py-2.5 font-['DM_Sans'] text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {status === "loading" ? "Saving..." : isAuthenticated ? "Activate Weekly Scans" : "Sign in to Track"}
        </button>
      </div>
    </div>
  );
}

function EmailCaptureBanner({ domain }: { domain: string }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "sent" | "error">("idle");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setStatus("loading");
    try {
      const reportUrl = typeof window !== "undefined" ? window.location.href : "";
      const res = await fetch("/api/email-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, domain, reportUrl, siteUrl: `https://${domain}` }),
      });
      setStatus(res.ok ? "sent" : "error");
    } catch {
      setStatus("error");
    }
  };

  if (status === "sent") {
    return (
      <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-6 text-center">
        <p className="font-['DM_Sans'] text-sm text-emerald-400">
          ✓ Report link sent. Check your inbox for the audit of <strong>{domain}</strong>.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/5 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-['DM_Sans'] font-semibold text-white">
            📧 Get this report in your inbox
          </p>
          <p className="font-['DM_Sans'] text-sm text-gray-400">
            We&apos;ll email a link to this live report.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            required
            className="rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 font-['DM_Sans'] text-sm text-white placeholder-gray-500 outline-none focus:border-indigo-500 transition-colors w-full sm:w-auto"
          />
          <button
            type="submit"
            disabled={status === "loading"}
            className="whitespace-nowrap rounded-lg bg-indigo-500 px-5 py-2.5 font-['DM_Sans'] text-sm font-semibold text-white transition-all hover:bg-indigo-400 disabled:opacity-50"
          >
            {status === "loading" ? "Sending..." : "Email me"}
          </button>
        </form>
      </div>
      {status === "error" && (
        <p className="mt-2 font-['DM_Sans'] text-xs text-red-400">
          Something went wrong. Please try again.
        </p>
      )}
    </div>
  );
}

function ShareReportBar({ domain }: { domain: string }) {
  const [shareStatus, setShareStatus] = useState<"idle" | "copied" | "manual">("idle");

  const reportPath = `/report/${encodeURIComponent(domain)}`;
  const url = typeof window === "undefined" ? reportPath : new URL(reportPath, window.location.origin).href;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setShareStatus("copied");
    } catch {
      setShareStatus("manual");
    }
  };

  return (
    <div className="rounded-2xl border border-white/6 bg-[#13161f] px-6 py-4">
      <label htmlFor="share-report-url" className="text-sm text-gray-300">Share the live report</label>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <input
          id="share-report-url"
          readOnly
          value={url}
          onFocus={(event) => event.currentTarget.select()}
          className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white"
        />
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="rounded-lg border border-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/5"
        >
          Copy link
        </button>
      </div>
      <p role="status" className="mt-2 text-xs text-gray-300">
        {shareStatus === "copied" && "Link copied."}
        {shareStatus === "manual" && "Select and copy the URL above."}
      </p>
    </div>
  );
}
