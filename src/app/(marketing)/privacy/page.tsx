import type { Metadata } from "next";
import Link from "next/link";
import { AppNavbar } from "@/components/layout/Navbar";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { Zap } from "lucide-react";

export const metadata: Metadata = {
  title: { absolute: "RankyPulse Privacy Policy — Your Data & Rights" },
  description:
    "Privacy Policy for RankyPulse — how we collect, use, and protect your data when you use our SEO audit platform.",
  robots: { index: true, follow: true },
  alternates: { canonical: "https://rankypulse.com/privacy" },
  openGraph: {
    title: "RankyPulse Privacy Policy",
    description: "How RankyPulse collects, uses, and protects your data when you use our SEO audit platform.",
    url: "https://rankypulse.com/privacy",
    siteName: "RankyPulse",
    type: "website",
    images: [{ url: "https://rankypulse.com/og.jpg", width: 1200, height: 630, alt: "RankyPulse Privacy Policy" }],
  },
};

export default function PrivacyPage() {
  return (
    <div style={{ background: "#0d0f14", minHeight: "100vh" }}>
      <AppNavbar />
      <div className="pt-16">
        <main className="mx-auto max-w-3xl px-6 py-16">
          <Link
            href="/"
            className="mb-8 inline-flex items-center gap-2 font-['DM_Sans'] text-sm text-gray-500 transition-colors hover:text-white"
          >
            <Zap size={16} className="text-indigo-400" />
            RankyPulse
          </Link>
          <h1 className="font-['Fraunces'] text-3xl font-bold text-white md:text-4xl">
            Privacy Policy
          </h1>
          <p className="mt-4 font-['DM_Sans'] text-sm text-gray-500">
            Last updated: December 2026
          </p>

          <div className="mt-12 space-y-10 font-['DM_Sans'] text-gray-300">
            <section>
              <h2 className="mb-3 font-semibold text-white">1. Introduction</h2>
              <p className="leading-relaxed">
                RankyPulse ("we," "us," or "our") is committed to protecting your privacy.
                This Privacy Policy explains how we collect, use, disclose, and safeguard
                your information when you use our SEO audit platform and related
                services.
              </p>
            </section>

            <section>
              <h2 className="mb-3 font-semibold text-white">2. Information We Collect</h2>
              <p className="mb-3 leading-relaxed">
                We collect information you provide directly, such as:
              </p>
              <ul className="list-inside list-disc space-y-2 text-gray-400">
                <li>Account information: email, username, display name, profile photo (when you sign in with Google or create an email account)</li>
                <li>Domains or URLs you submit for audits</li>
                <li>Payment information (processed by Stripe or Razorpay — we do not store full card details)</li>
                <li>Communications with our support team</li>
              </ul>
              <p className="mt-3 leading-relaxed">
                We also automatically collect: usage data (audits run, features used),
                device and browser information, IP address, and cookies or similar
                technologies for session management and analytics.
              </p>
            </section>

            <section className="space-y-3"><h2 className="text-xl font-semibold text-white">Free branded report and checkout feedback</h2>
<p>We store the domain, branding, creation time and PDF privately with your account to make the same report available for download and limit the offer to one per account. If you choose to tell us why you paused checkout, we keep your latest selected reason and time under a hashed account identifier. We use aggregate checkout counts and feedback to improve the purchase process. You can request deletion through support.</p></section>
            <section id="google-reporting" className="scroll-mt-24 space-y-4 leading-relaxed">
              <h2 className="text-xl font-semibold text-white">Optional Google reporting</h2>
              <p>Signing in with Google uses basic profile information. The separate Google reporting window asks for read-only access to each service you choose. You can use the homepage audit without connecting either service.</p>
              <p>Search Console access lets the report read clicks, impressions, click-through rate and average search position for the property you enter. Google Analytics access lets it read GA4 session totals and session sources for the property ID you enter. It groups identifiable referrals from ChatGPT, Gemini and Perplexity. Google grants these permissions at account level, so they may cover other properties available to your Google account. RankyPulse requests report data only for the property you enter.</p>
              <p>The reporting window sends the property identifier and date ranges directly to Google over HTTPS. It uses a temporary Google access token in the browser to display a comparison of two 28-day periods. This feature does not send your reporting token or returned metrics to RankyPulse servers, advertising services, AI providers or client portals. It does not change your Google settings or schedule background imports.</p>
              <p>Close the reporting window to clear its displayed results. If you print or save a PDF, you control that copy and must delete it separately. Closing the window does not revoke Google permissions. You can remove RankyPulse from <a className="underline" href="https://myaccount.google.com/connections">your Google account connections</a> at any time. For help or account deletion requests, contact <a className="underline" href="mailto:support@rankypulse.com">support@rankypulse.com</a>.</p>
              <p>RankyPulse uses Google API data in accordance with the <a className="underline" href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including its Limited Use requirements.</p>
            </section>

            <section>
              <h2 className="mb-3 font-semibold text-white">3. How We Use Your Information</h2>
              <p className="leading-relaxed">
                We use your information to: provide and improve the Service; process
                payments; send transactional and product-related emails; analyze usage
                and fix issues; enforce our terms; comply with legal obligations; and
                communicate with you about updates or offers (with your consent where
                required).
              </p>
            </section>

            <section>
              <h2 className="mb-3 font-semibold text-white">4. Payment Processing</h2>
              <p className="leading-relaxed">
                For payments, we use third-party processors:
              </p>
              <ul className="mt-2 list-inside list-disc space-y-2 text-gray-400">
                <li><strong className="text-gray-300">Stripe</strong> — for USD payments. Stripe&apos;s privacy policy applies to payment data they process: <a href="https://stripe.com/privacy" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:text-indigo-300 transition-colors">stripe.com/privacy</a></li>
                <li><strong className="text-gray-300">Razorpay</strong> — for INR and USD payments. For USD Agency Pro payment links, account email and phone number are shared with Razorpay for payment processing; the phone number is not stored by RankyPulse or used for marketing. Razorpay&apos;s privacy practices are described at: <a href="https://razorpay.com/privacy-policy/" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:text-indigo-300 transition-colors">razorpay.com/privacy-policy</a></li>
              </ul>
              <p className="mt-3 leading-relaxed">
                We do not store your full payment card details. For international
                payments and support, contact{" "}
                <a
                  href="https://razorpay.com/support"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  Razorpay Support
                </a>{" "}
                for payment-related inquiries.
              </p>
            </section>

            <section>
              <h2 className="mb-3 font-semibold text-white">5. Data Sharing and Disclosure</h2>
              <p className="leading-relaxed">
                We may share data with: service providers (hosting, analytics, email);
                payment processors (Stripe, Razorpay); and where required by law or to
                protect our rights. We do not sell your personal data.
              </p>
            </section>

            <section>
              <h2 className="mb-3 font-semibold text-white">6. Data Retention</h2>
              <p className="leading-relaxed">
                We retain your data for as long as your account is active or as needed to
                provide the Service. Audit results and logs may be retained for
                analytics and support. You may request deletion of your account and
                associated data.
              </p>
            </section>

            <section>
              <h2 className="mb-3 font-semibold text-white">7. Security</h2>
              <p className="leading-relaxed">
                We use industry-standard measures to protect your data, including
                encryption in transit (HTTPS), secure authentication, and access
                controls. However, no method of transmission over the internet is 100%
                secure.
              </p>
            </section>

            <section>
              <h2 className="mb-3 font-semibold text-white">8. Your Rights</h2>
              <p className="leading-relaxed">
                Depending on your location, you may have rights to access, correct,
                delete, or export your data, or object to processing. Contact us at{" "}
                <a
                  href="mailto:support@rankypulse.com"
                  className="text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  support@rankypulse.com
                </a>{" "}
                to exercise these rights.
              </p>
            </section>

            <section>
              <h2 className="mb-3 font-semibold text-white">9. Cookies</h2>
              <p className="leading-relaxed">
                We use cookies and similar technologies for authentication, session
                management, and analytics. You can manage cookie preferences in your
                browser settings.
              </p>
            </section>

            <section>
              <h2 className="mb-3 font-semibold text-white">10. Contact</h2>
              <p className="leading-relaxed">
                For privacy questions or requests, contact us at{" "}
                <a
                  href="mailto:support@rankypulse.com"
                  className="text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  support@rankypulse.com
                </a>
                .
              </p>
            </section>
          </div>

          <div className="mt-16 flex gap-4">
            <Link
              href="/"
              className="rounded-xl border border-white/10 px-6 py-3 font-['DM_Sans'] text-sm font-medium text-gray-400 transition-colors hover:border-white/20 hover:text-white"
            >
              Back to home
            </Link>
            <Link
              href="/terms"
              className="rounded-xl bg-indigo-500 px-6 py-3 font-['DM_Sans'] text-sm font-semibold text-white transition-colors hover:bg-indigo-400"
            >
              Terms of Service
            </Link>
          </div>
        </main>
        <LandingFooter />
      </div>
    </div>
  );
}
