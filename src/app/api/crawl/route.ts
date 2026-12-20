import {signals} from "@/lib/advanced";
import { NextRequest, NextResponse } from 'next/server';
import { buildAuditData, checkBrokenLinks, extractInternalLinks, fetchHTML, fetchPSI, withTimeout } from '@/lib/homepage-audit';

export const runtime = 'edge';

// ── 30-minute result cache (per edge function instance) ──────────
interface CachedResult { data: Record<string, unknown>; expiresAt: number }
const resultCache = new Map<string, CachedResult>();
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

function getCached(domain: string): Record<string, unknown> | null {
  const entry = resultCache.get(domain);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) { resultCache.delete(domain); return null; }
  return entry.data;
}

function setCached(domain: string, data: Record<string, unknown>) {
  // Evict old entries when cache grows large
  if (resultCache.size > 200) {
    const now = Date.now();
    for (const [k, v] of resultCache) {
      if (now > v.expiresAt) resultCache.delete(k);
    }
  }
  resultCache.set(domain, { data, expiresAt: Date.now() + CACHE_TTL_MS });
}

// ── Rate limiting ────────────────────────────────────────────────
const rateMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (entry && now < entry.resetAt) {
    if (entry.count >= 10) return false;
    entry.count++;
  } else {
    rateMap.set(ip, { count: 1, resetAt: now + 60_000 });
  }
  if (rateMap.size > 5000) {
    for (const [k, v] of rateMap) {
      if (Date.now() > v.resetAt) rateMap.delete(k);
    }
  }
  return true;
}

// ── Main handler ─────────────────────────────────────────────────
export async function GET(req: NextRequest) {
  const domain = req.nextUrl.searchParams.get('domain');
  if (!domain) {
    return NextResponse.json({ error: 'Domain required' }, { status: 400 });
  }

  const cleanDomain = domain
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .toLowerCase()
    .trim();

  if (!cleanDomain || ! /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(cleanDomain) || cleanDomain.length > 253) {
    return NextResponse.json({ error: 'Invalid domain' }, { status: 400 });
  }

  // Return cached result if available (saves 5-25 seconds on repeat audits)
  const cached = req.nextUrl.searchParams.get('fresh') === '1' ? null : getCached(cleanDomain);
  if (cached) {
    return NextResponse.json({ ...cached, _cached: true });
  }

  // Rate limit
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: 'rate_limited', message: 'Too many requests — wait a minute' },
      { status: 429 }
    );
  }

  try {
    const page = await withTimeout(fetchHTML(cleanDomain), 9000, null);
    if (!page?.html.trim()) {
      return NextResponse.json({
        error: 'unreachable',
        domain: cleanDomain,
        score: null,
        message: `Could not fetch homepage HTML for ${cleanDomain}.`,
      });
    }

    const [psi, links] = await Promise.all([
      withTimeout(fetchPSI(page.url), 10000, null),
      checkBrokenLinks(extractInternalLinks(page.html, page.url)),
    ]);
    const auditData = {...buildAuditData(cleanDomain, page.html, psi, links, page.url, page.complete),advanced:signals(page.html,psi)};

    // Cache the result for 30 minutes
    setCached(cleanDomain, auditData as unknown as Record<string, unknown>);

    return NextResponse.json(auditData);

  } catch {
    return NextResponse.json({
      error: 'failed',
      domain: cleanDomain,
      score: null,
      message: 'Unexpected error during audit',
    });
  }
}
