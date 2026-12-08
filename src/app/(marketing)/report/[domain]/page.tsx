import type { Metadata } from "next";
import { Suspense } from "react";
import { AuditDomainClient } from "./AuditDomainClient";
import { ReportShell } from "@/components/layout/ReportShell";
import { getDomainInsight } from "@/lib/report-insights";
import { clampDesc } from "@/lib/metadata";

const BASE = "https://rankypulse.com";

type Props = {
  params: Promise<{ domain: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { domain } = await params;
  return {
    title: { absolute: `Free SEO Audit for ${domain} — Scores, Issues & Fixes | RankyPulse` },
    description: clampDesc(`Scan one homepage for SEO findings, available mobile lab measurements, and a sample of internal links.`),
    robots: { index: true, follow: true },
    alternates: { canonical: `${BASE}/report/${domain}` },
    openGraph: {
      title: `SEO Audit Report: ${domain}`,
      description: `Homepage scan for ${domain} with observed SEO findings and suggested fixes.`,
      url: `${BASE}/report/${domain}`,
      siteName: "RankyPulse",
      type: "website",
      images: [{ url: `${BASE}/og.jpg`, width: 1200, height: 630, alt: `RankyPulse SEO Audit Report for ${domain}` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `SEO Audit Report: ${domain}`,
      description: `Homepage scan for ${domain} with observed SEO findings and suggested fixes.`,
      images: [`${BASE}/og.jpg`],
    },
  };
}

export default async function AuditDomainPage({ params }: Props) {
  const { domain } = await params;
  const insight = getDomainInsight(domain);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: `SEO Audit Report for ${domain}`,
    description: `Homepage scan for ${domain} with observed SEO findings.`,
    url: `${BASE}/report/${domain}`,
    isPartOf: {
      "@type": "WebSite",
      name: "RankyPulse",
      url: BASE,
    },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: BASE },
        { "@type": "ListItem", position: 2, name: "SEO Audit", item: `${BASE}/audit` },
        { "@type": "ListItem", position: 3, name: `${domain} Report`, item: `${BASE}/report/${domain}` },
      ],
    },
  };

  return (
    <ReportShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      {/* ── Server-rendered case study — visible to Googlebot before JS loads ── */}
      <div className="px-6 pt-8 pb-2 max-w-3xl">

        {/* Breadcrumb */}
        <nav className="text-xs text-gray-500 mb-4">
          <a href="/" className="hover:text-gray-300">Home</a>
          {" › "}
          <a href="/audit" className="hover:text-gray-300">SEO Audit</a>
          {" › "}
          <span className="text-gray-300">{domain} Report</span>
        </nav>

        {/* H1 + category tag */}
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xs bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded px-2 py-0.5">
            {insight.category}
          </span>
        </div>
        <h1 className="text-2xl font-bold text-white mb-3">
          Free SEO Audit for {domain}
        </h1>

      </div>

      <Suspense fallback={null}>
        <AuditDomainClient domain={domain} />
      </Suspense>

      <div className="px-6 pb-6 max-w-3xl">
        <h2 className="mb-3 text-xl font-semibold text-white">General SEO guidance</h2>
        <p className="mb-4 text-sm text-gray-300">Examples and background about this type of site.</p>

        {/* ── Section 1: SEO Summary ── */}
        <section className="mb-6 border border-white/5 rounded-xl p-5 bg-white/[0.02]">
          <h2 className="text-base font-semibold text-white mb-2">
            Background on {domain}
          </h2>
          <p className="text-gray-400 text-sm leading-relaxed">
            {insight.verdict}
          </p>
        </section>

        {/* ── Section 2: Top Issues ── */}
        <section className="mb-6 border border-white/5 rounded-xl p-5 bg-white/[0.02]">
          <h2 className="text-base font-semibold text-white mb-3">
            Common SEO Issues on Sites Like {domain}
          </h2>
          <ul className="space-y-2">
            {insight.topIssues.map((issue, i) => (
              <li key={i} className="flex gap-2.5 text-sm text-gray-400">
                <span className="text-red-400 mt-0.5 shrink-0">✗</span>
                {issue}
              </li>
            ))}
          </ul>
        </section>

        {/* ── Section 3: How to Fix ── */}
        <section className="mb-6 border border-white/5 rounded-xl p-5 bg-white/[0.02]">
          <h2 className="text-base font-semibold text-white mb-3">
            Examples of SEO fixes
          </h2>
          <ol className="space-y-2">
            {insight.fixes.map((fix, i) => (
              <li key={i} className="flex gap-2.5 text-sm text-gray-400">
                <span className="text-blue-400 font-mono shrink-0">{i + 1}.</span>
                {fix}
              </li>
            ))}
          </ol>
        </section>

        {/* ── Section 4: What You Can Learn ── */}
        <section className="mb-6 border border-white/5 rounded-xl p-5 bg-white/[0.02]">
          <h2 className="text-base font-semibold text-white mb-3">
            What SEO Professionals Learn From Auditing {domain}
          </h2>
          <ul className="space-y-2">
            {insight.lessons.map((lesson, i) => (
              <li key={i} className="flex gap-2.5 text-sm text-gray-400">
                <span className="text-yellow-400 mt-0.5 shrink-0">→</span>
                {lesson}
              </li>
            ))}
          </ul>
        </section>

        {/* ── CTA ── */}
        <section className="mb-6 rounded-xl p-5 bg-blue-600/10 border border-blue-500/20">
          <p className="text-sm text-gray-300 mb-3">
            <strong className="text-white">Run a free audit on your own site</strong> — get the same analysis in under 30 seconds.
            No signup required.
          </p>
          <a
            href="/audit"
            className="inline-block bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            Audit My Website Free →
          </a>
        </section>

        {/* ── Internal Links ── */}
        <section className="mb-6">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-widest mb-3">
            Learn more about SEO
          </h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {[
              { label: "Technical SEO Checklist", href: "/guides/technical-seo-checklist" },
              { label: "How to Do an SEO Audit", href: "/guides/how-to-do-seo-audit" },
              { label: "Fix Core Web Vitals", href: "/guides/fix-core-web-vitals" },
              { label: "What is LCP and How to Fix It", href: "/blog/lcp-fix-guide" },
              { label: "Internal Linking Strategy", href: "/blog/internal-linking-strategy" },
              { label: "SEO Pricing & Plans", href: "/pricing" },
            ].map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="flex items-center gap-2 text-sm text-gray-400 hover:text-blue-400 transition-colors"
              >
                <span className="text-blue-500/60">›</span>
                {link.label}
              </a>
            ))}
          </div>
        </section>

      </div>
    </ReportShell>
  );
}
