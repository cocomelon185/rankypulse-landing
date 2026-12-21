import type { MetadataRoute } from "next";
import { BLOG_POSTS } from "@/lib/blog-posts";
import { getAllAuditLandings } from "@/lib/pseo/auditPages";

const BASE = "https://rankypulse.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const blogEntries: MetadataRoute.Sitemap = BLOG_POSTS.map((post) => ({
    url: `${BASE}/blog/${post.slug}`,
    lastModified: new Date(post.publishedAt),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  return [
    { url: `${BASE}/audit-methodology`, changeFrequency: "monthly", priority: 0.7 },
    {url:BASE+"/free-branded-report",changeFrequency:"monthly",priority:0.8},
    {url:BASE+"/compare/rankypulse-vs-seoptimer",changeFrequency:"monthly",priority:0.8},
    {url:BASE+"/compare/rankypulse-vs-seobility",changeFrequency:"monthly",priority:0.8},
    { url: `${BASE}/`, changeFrequency: "weekly", priority: 1.0 },
    { url: `${BASE}/audit`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${BASE}/pricing`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/blog`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${BASE}/contact`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE}/tools`, changeFrequency: "monthly", priority: 0.7 },
    // Legal
    { url: `${BASE}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/terms`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/cookies`, changeFrequency: "yearly", priority: 0.2 },
    // Tool pages
    { url: `${BASE}/seo-audit-tool`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/technical-seo-audit`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/meta-tag-checker`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/internal-link-checker`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/redirect-checker`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/competitor-seo-analysis`, changeFrequency: "monthly", priority: 0.7 },
    // Guides
    { url: `${BASE}/guides/technical-seo-checklist`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/guides/how-to-do-seo-audit`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/guides/seo-audit-template`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/guides/fix-core-web-vitals`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/guides/internal-linking-strategy`, changeFrequency: "monthly", priority: 0.7 },
    // New pages
    { url: `${BASE}/changelog`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${BASE}/compare/rankypulse-vs-ahrefs`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/roadmap`, changeFrequency: "weekly", priority: 0.6 },
    // Solutions
    { url: `${BASE}/white-label-seo-audit-report-sample`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/seo-audit-for-small-business`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/seo-audit-for-freelancers`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/seo-audit-for-ecommerce`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/seo-audit-for-shopify`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/seo-audit-for-wordpress`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/seo-audit-for-saas`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/seo-audit-for-agencies`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/seo-audit-for-nonprofits`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/seo-audit-for-local-business`, changeFrequency: "monthly", priority: 0.7 },
    // Programmatic SEO: public report pages for well-known domains
    // These seed Google's index so people searching "[domain] SEO audit" can find us.
    ...[
      'shopify.com', 'wordpress.com', 'wix.com', 'squarespace.com', 'webflow.com',
      'github.com', 'medium.com', 'substack.com', 'notion.so', 'hubspot.com',
      'mailchimp.com', 'buffer.com', 'hootsuite.com', 'canva.com', 'figma.com',
      'stripe.com', 'vercel.com', 'netlify.com', 'digitalocean.com', 'cloudflare.com',
      'semrush.com', 'ahrefs.com', 'moz.com', 'yoast.com', 'sitebulb.com',
      'seoptimer.com', 'woorank.com', 'ubersuggest.com', 'neilpatel.com', 'backlinko.com',
    ].map((domain) => ({
      url: `${BASE}/report/${domain}`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
    // Programmatic SEO: /audit/[slug] landing pages
    ...getAllAuditLandings().map((page) => ({
      url: `${BASE}/audit/${page.slug}`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    // Programmatic SEO: /seo/[slug] pages with their own canonical URLs
    { url: `${BASE}/seo/competitor-seo-analysis`, changeFrequency: 'monthly' as const, priority: 0.7 },
    { url: `${BASE}/seo/keyword-gap-analysis`, changeFrequency: 'monthly' as const, priority: 0.7 },
    // NOTE: /audit/results, /dashboard, /auth/*, and all app routes
    // are intentionally excluded — they require auth or are session-specific.
    ...blogEntries,
  ];
}
