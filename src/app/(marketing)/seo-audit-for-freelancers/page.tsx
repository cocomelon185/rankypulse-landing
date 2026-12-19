import type { Metadata } from "next";
import FreelancerSEOClient from "./FreelancerSEOClient";
export const metadata: Metadata = {
  title: { absolute: "SEO Audit Tool for Freelancers & SEO Consultants | RankyPulse" },
  description: "Scope client projects with a free homepage SEO check, practical recommendations and a customizable sample report. Explore Pro PDF access.",
  alternates: { canonical: "https://rankypulse.com/seo-audit-for-freelancers" },
  openGraph: { title: "SEO Audit Tool for Freelancers | RankyPulse", description: "Try a free homepage check and personalized sample report.", url: "https://rankypulse.com/seo-audit-for-freelancers", images: ["/og.jpg"] },
};
export default function Page() { return <FreelancerSEOClient/>; }
