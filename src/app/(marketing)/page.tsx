
import { Hero } from "@/components/landing/Hero";
import { TrustProofSection } from "@/components/landing/TrustProofSection";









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
    "Mobile lab measurements when available",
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
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-5"><a href="/" className="text-xl font-bold tracking-tight">RankyPulse</a><nav className="flex gap-4 text-sm"><a href="/tools">Tools</a><a href="/pricing">Pricing</a><a href="/app/reports">Reports</a><a href="/auth/signin">Sign in</a></nav></header>
      {/* pt-16 accounts for the fixed 64px navbar */}
      <div>
        <Hero />
        <TrustProofSection />
        <section className="mx-auto max-w-6xl px-5 py-14" style={{contentVisibility:"auto",containIntrinsicSize:"auto 480px"}}>
          <p className="text-sm font-semibold tracking-wider text-teal-300">AGENCY WORKSPACE</p>
          <h2 className="mt-3 text-3xl font-bold">From first inquiry to a client proposal</h2>
          <div className="my-7 grid gap-4 md:grid-cols-3">
          {[
            ["01","Capture inquiries","Add an HTML form to your site. Visitors confirm consent on RankyPulse before sharing contact details."],
            ["02","Compare the evidence","Review two homepages side by side or see which findings changed since a saved scan."],
            ["03","Present a plan","Edit your scope, timeline and fee. Download a proposal PDF or share a protected homepage report."]
          ].map(([n,title,body])=><article key={n} className="rounded-2xl border border-white/15 bg-white/5 p-6"><span className="text-teal-300">{n}</span><h3 className="my-3 text-xl font-semibold">{title}</h3><p className="text-slate-300">{body}</p></article>)}
          </div><a href="/pricing#demo" className="inline-block rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white">Try the agency demo</a> <a className="ml-3 inline-block py-3 underline" href="/white-label-seo-audit-report-sample">Brand a sample PDF</a>
        </section>
        <section className="mx-auto max-w-6xl space-y-3 px-5 pb-12 text-slate-300">
          <h2 className="text-2xl font-bold text-white">Compare Google search and referral traffic</h2>
          <p>Optionally connect Search Console or Google Analytics with read-only access. Compare two 28-day periods for search performance or GA4 sessions, including identifiable AI referrals.</p>
          <a href="/app/integrations" className="underline">Open Google reporting</a> · <a href="/privacy#google-reporting" className="underline">How we use Google data</a>
        </section>
        <RecentPosts />
        <LandingFooter />
      </div>
    </div>
  );
}
