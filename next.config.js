const path = require("path");

/** @type {import('next').NextConfig} */
module.exports = {
  // Ensures all URLs are canonical — no trailing-slash variants
  trailingSlash: false,

  // Compress all responses (Brotli/gzip) — reduces page transfer size by ~30%
  compress: true,

  // Optimize images automatically
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30, // 30 days
  },

  // Experimental: enable optimistic client navigation
  experimental: {
    optimisticClientCache: true,
  },

  async headers() {
    return [
      {
        source: "/robots.txt",
        headers: [{ key: "Cache-Control", value: "no-store, max-age=0" }],
      },
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://analytics.ahrefs.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https:; frame-ancestors 'none'",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
      {
        source: "/google-reports",
        headers:[
         {key:"Content-Security-Policy",value:"default-src 'none'; script-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/client; style-src 'unsafe-inline' https://accounts.google.com/gsi/style; connect-src 'self' https://accounts.google.com https://www.googleapis.com https://analyticsdata.googleapis.com; frame-src https://accounts.google.com; frame-ancestors 'none'"},
         {key:"Cross-Origin-Opener-Policy",value:"same-origin-allow-popups"}
        ]
      },
    ];
  },

  async redirects() {
    return [
      // www → non-www (permanent 301) — prevents www/non-www canonical split
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.rankypulse.com" }],
        destination: "https://rankypulse.com/:path*",
        permanent: true,
      },
      // Fix rank-tracker typo → correct URL
      {
        source: "/app/rank-tracker",
        destination: "/app/rank-tracking",
        permanent: true,
      },
    ];
  },
};
