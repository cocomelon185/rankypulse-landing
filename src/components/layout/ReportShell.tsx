"use client";

import Link from "next/link";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { Sidebar, MobileSidebar } from "@/components/layout/Sidebar";
import { TopNav } from "@/components/layout/TopNav";

/**
 * A lightweight shell for public report pages (/report/[domain]).
 * - Shows public navigation to guests
 * - Shows Sidebar only when user is logged in
 */
export function ReportShell({ children }: { children: React.ReactNode }) {
    const { data: session } = useSession();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const isLoggedIn = !!session?.user;

    return (
        <div className="flex flex-col min-h-screen bg-[#0d0f14] overflow-hidden">
            {isLoggedIn ? (
                <TopNav onMenuClick={() => setMobileMenuOpen(true)} />
            ) : (
                <nav aria-label="RankyPulse" className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 px-6 text-white">
                    <Link href="/" className="font-semibold">RankyPulse</Link>
                    <div className="flex items-center gap-4 text-sm">
                        <Link href="/audit">Run an audit</Link>
                        <Link href="/auth/signin">Sign in</Link>
                    </div>
                </nav>
            )}

            <div className="flex flex-1 overflow-hidden h-[calc(100vh-56px)]">
                {/* Sidebar — only shown to authenticated users to avoid SEO redirect signals */}
                {isLoggedIn && <Sidebar hFull />}
                {isLoggedIn && (
                    <MobileSidebar
                        isOpen={mobileMenuOpen}
                        onClose={() => setMobileMenuOpen(false)}
                    />
                )}

                {/* Main Content Area */}
                <div className="flex-1 flex flex-col min-w-0 h-full overflow-y-auto scrollbar-hide">
                    <main className="flex-1 flex flex-col pt-0">
                        <div className="flex-1 w-full animate-in fade-in duration-700">
                            {children}
                        </div>
                    </main>
                </div>
            </div>
        </div>
    );
}
