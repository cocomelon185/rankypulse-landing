import { AppNavbar } from "@/components/layout/Navbar";
import { Hero } from "@/components/landing/Hero";
import { TrustProofSection } from "@/components/landing/TrustProofSection";
import { FeatureGrid } from "@/components/landing/FeatureGrid";
import { PersonaTabs } from "@/components/landing/PersonaTabs";
import { AuditPreviewSection } from "@/components/landing/AuditPreviewSection";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Testimonials } from "@/components/landing/Testimonials";
import { ComparisonTable } from "@/components/landing/ComparisonTable";
import { SampleReports } from "@/components/landing/SampleReports";
import { PricingTeaser } from "@/components/landing/PricingTeaser";
import { FinalCTA } from "@/components/landing/FinalCTA";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { RecentPosts } from "@/components/landing/RecentPosts";

const softwareAppSchema = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "RankyPulse",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  url: "https://rankypulse.com",
  description:
    "Free SEO audit tool that scans your website for observed page metadata, headings and link responses, with prioritized guidance. Performance data is included only when available.",
  featureList: [
    "Full site SEO audit",
    "Technical SEO error detection",
    "Core Web Vitals analysis",
    "Broken link checker",
    "On-page SEO scoring",
  ],
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
    description: "Free homepage check; full crawl access and page limits depend on the account plan",
  },
  screenshot: {
    "@type": "ImageObject",
    url: "https://rankypulse.com/og-image.png",
    width: 1200,
    height: 630,
  },
  provider: {
    "@type": "Organization",
    name: "RankyPulse",
    url: "https://rankypulse.com",
    logo: {
      "@type": "ImageObject",
      url: "https://rankypulse.com/icon.png",
    },
  },
};

export default function HomePage() {
  return (
    <div className="bg-background min-h-screen text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareAppSchema) }}
      />
      <AppNavbar />
      {/* pt-16 accounts for the fixed 64px navbar */}
      <div className="pt-16">
        <Hero />
        <TrustProofSection />
        <FeatureGrid />
        <PersonaTabs />
        <AuditPreviewSection />
        <HowItWorks />
        <Testimonials />
        <ComparisonTable />
        <RecentPosts />
        <SampleReports />
        <PricingTeaser />
        <FinalCTA />
        <LandingFooter />
      </div>
    </div>
  );
}
