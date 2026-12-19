import type { Metadata } from "next";
import AgencySEOClient from "./AgencySEOClient";

export const metadata: Metadata = {
  title: { absolute: "White Label SEO Audit Tool for Agencies | RankyPulse" },
  description: "Preview a branded SEO audit PDF, run a free homepage check and turn observed issues into client-ready recommendations. Explore RankyPulse Agency Pro.",
  alternates: { canonical: "https://rankypulse.com/seo-audit-for-agencies" },
  openGraph: { title: "White Label SEO Audit Tool for Agencies | RankyPulse", description: "Try a personalized sample PDF and a free homepage SEO check.", url: "https://rankypulse.com/seo-audit-for-agencies", type: "website", images: ["/og.jpg"] },
};
export default function Page() { return <AgencySEOClient/>; }
