import type { Metadata } from "next";
import PricingClientPage from "./PricingClientPage";

export async function generateMetadata(): Promise<Metadata> {
    const title = "RankyPulse Pricing | SEO Reports for Agencies";
    const description =
        "Compare free homepage checks, Starter crawls and Agency Pro reports, proposals and lead forms.";

    return {
        title: { absolute: title },
        description,
        alternates: { canonical: "/pricing" },
        robots: { index: true, follow: true },
        openGraph: {
            title,
            description,
            url: "/pricing",
            siteName: "RankyPulse",
            type: "website",
            images: [
                { url: "/og.jpg", width: 1200, height: 630, alt: "RankyPulse — Pricing" },
            ],
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: ["/og.jpg"],
        },
    };
}

export default function PublicPricingPage() {
    return (
        <>
            <PricingClientPage />
        </>
    );
}
