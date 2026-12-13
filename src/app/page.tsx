import type { Metadata } from "next";
import MarketingHome from "@/app/(marketing)/page";

export const metadata: Metadata = {
  title: { absolute: "RankyPulse — Free SEO Audit & Fix Tool" },
  description:
    "Run a free homepage SEO check. Review observed metadata, headings and link findings, then use the prioritized guidance to plan your fixes.",
  alternates: { canonical: "https://rankypulse.com" },
};

export default function Page() {
  return <MarketingHome />;
}
