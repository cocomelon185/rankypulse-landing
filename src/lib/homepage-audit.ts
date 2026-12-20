import type { AuditIssueData, HomepageAuditEvidence } from './audit-data';

export async function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((resolve) => { timer = setTimeout(() => resolve(fallback), ms); }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchHTML(domain: string): Promise<{ html: string; url: string; complete: boolean } | null> {
  const signal = AbortSignal.timeout(8500);
  for (const url of [`https://${domain}`, `https://www.${domain}`]) {
    try {
      const response = await fetch(url, {
        signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; RankyPulse/1.0)',
          Accept: 'text/html',
        },
      });
      if (!response.ok || !(response.headers.get('content-type') ?? '').includes('text/html')) {
        void response.body?.cancel().catch(() => {});
        continue;
      }
      const reader = response.body?.getReader();
      if (!reader) continue;

      const decoder = new TextDecoder();
      const limit = 512_000;
      let html = '';
      let bytes = 0;
      let complete = false;
      try {
        while (bytes < limit) {
          const { done, value } = await reader.read();
          if (done) {
            complete = true;
            break;
          }
          const chunk = value.subarray(0, limit - bytes);
          bytes += chunk.byteLength;
          html += decoder.decode(chunk, { stream: true });
        }
      } catch {
        // Keep received markup as partial evidence when the body stalls.
      } finally {
        void reader.cancel().catch(() => {});
      }

      if (html.trim()) return { html: html + decoder.decode(), url: response.url || url, complete };
    } catch {
      // Try the alternate homepage host within the shared time budget.
    }
  }
  return null;
}

export async function fetchPSI(pageUrl: string): Promise<Record<string, unknown> | null> {
  const params = new URLSearchParams({ url: pageUrl, strategy: 'mobile' });
  if (process.env.GOOGLE_PSI_KEY) params.set('key', process.env.GOOGLE_PSI_KEY);

  try {
    const response = await fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${params}`, {
      signal: AbortSignal.timeout(9500),
      headers: { Accept: 'application/json' },
    });
    return response.ok ? await response.json() as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

// ── Crawl Internal Links ──────────────────────────────────────────
export function extractInternalLinks(html: string, pageUrl: string): string[] {
  const origin = new URL(pageUrl).origin;
  const links = new Set<string>();

  for (const match of visibleMarkup(html).matchAll(/<a\b[^>]*>/gi)) {
    const href = readAttributes(match[0]).href;
    if (!href || href.startsWith('#')) continue;
    try {
      const url = new URL(href, pageUrl);
      if (url.origin !== origin || !['http:', 'https:'].includes(url.protocol)) continue;
      url.hash = '';
      if (url.href !== pageUrl) links.add(url.href);
    } catch {
      // Ignore malformed hrefs.
    }
  }
  return [...links];
}

export async function checkBrokenLinks(links: string[]) {
  const sample = links.slice(0, 5);
  const results = await Promise.all(sample.map(async (url) => {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(2500),
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RankyPulseBot/1.0)' },
        redirect: 'manual',
      });
      void response.body?.cancel().catch(() => {});
      return { url, status: response.status };
    } catch {
      return { url, status: null };
    }
  }));
  return results;
}

function visibleMarkup(html: string) {
  return html.replace(/<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
}

function readAttributes(tag: string) {
  return Object.fromEntries(
    Array.from(tag.matchAll(/\s+([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g),
      ([, name, double, single, unquoted]) => [name.toLowerCase(), double ?? single ?? unquoted])
  );
}

// ── Parse issues from real data ──────────────────────────────────
export function buildAuditData(
  domain: string,
  html: string,
  psi: Record<string, unknown> | null,
  linkResults: HomepageAuditEvidence['links'] = [],
  pageUrl = `https://${domain}/`,
  htmlComplete = true
) {

  const issues: (Omit<AuditIssueData, 'trafficImpact' | 'serpBefore' | 'serpAfter' | 'category'> & { isLocked: boolean })[] = [];

  // Performance from PSI
  const lhr = psi?.lighthouseResult as Record<string, unknown> | undefined;
  const cats = (lhr?.categories as Record<string, unknown> | undefined) ?? {};
  const audits = (lhr?.audits ?? {}) as Record<string, unknown>;

  const rawPerformance = (cats.performance as { score?: number } | undefined)?.score;
  const perfScore = typeof rawPerformance === 'number' && Number.isFinite(rawPerformance) ? Math.round(rawPerformance * 100) : null;
  const labMetric = (key: string) => {
    const value = (audits[key] as { numericValue?: number } | undefined)?.numericValue;
    return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
  };
  const lcpMs = labMetric('largest-contentful-paint');
  const cls = labMetric('cumulative-layout-shift');

  const markup = visibleMarkup(html);
  const metaTags = Array.from(markup.matchAll(/<meta\b[^>]*>/gi), ([tag]) => readAttributes(tag));
  const metaDesc = metaTags.find((tag) => tag.name?.toLowerCase() === 'description' && tag.content?.trim())?.content?.trim() ?? '';
  const hasMeta = Boolean(metaDesc);
  const canonical = Array.from(markup.matchAll(/<link\b[^>]*>/gi), ([tag]) => readAttributes(tag))
    .find((tag) => tag.rel?.toLowerCase().split(/\s+/).includes('canonical'))?.href?.trim() ?? '';
  const title = markup.match(/<title(?:\s[^>]*)?>([^<]*)<\/title>/i)?.[1]?.trim() ?? '';
  const pageTitle = title || domain;
  const h1Count = Array.from(markup.matchAll(/<h1[\s>]/gi)).length;
  const hasH1 = Array.from(markup.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1\s*>/gi)).some(m=>m[1].replace(/<[^>]+>|&nbsp;/gi,'').trim() || /<img\b[^>]+\balt=["'][^"']+/i.test(m[1]));
  const hasOG = metaTags.some((tag) => tag.property?.toLowerCase() === 'og:title' && tag.content?.trim());
  const hasSchema = Array.from(html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<script\b[^>]*>/gi))
    .some(([tag]) => readAttributes(tag).type?.toLowerCase() === 'application/ld+json');
  const brokenLinks = linkResults.filter(({ status }) => status === 404 || status === 410);
  const robots = metaTags.filter(t => ['robots','googlebot'].includes(t.name?.toLowerCase())).map(t => t.content?.trim()).filter(Boolean).join(', ');
  if (/(?:^|[\s,])(noindex|none)(?=$|[\s,])/i.test(robots)) {
    issues.push({id:'index-directive',priority:'high',status:'open',isLocked:false,
      title:'Check homepage indexing restrictions',description:'Robots or Googlebot meta directives include '+robots.slice(0,180),
      impact:'A crawler that observes noindex may exclude this page from results.',timeEstimateMinutes:10,
      howToFix:['Confirm this homepage should appear in search. Keep intentional exclusions.','For a public homepage, remove the blocking directive in the CMS and check the X-Robots-Tag header.','Inspect the published URL in Search Console and verify indexing is allowed.']});
  }
  if (htmlComplete && !canonical) {
    issues.push({id:'canonical-review',priority:'low',status:'open',isLocked:false,title:'Review the preferred homepage URL',
      description:'No nonempty canonical link was found in the homepage HTML.',impact:'Duplicate versions may compete for selection.',timeEstimateMinutes:10,
      howToFix:['Check if other versions of '+pageUrl+' serve the same content.','If duplicates exist, point their canonical links to the preferred indexable URL.','Rescan and compare the canonical with the URL selected in Search Console.']});
  }

  // Build issues
  if (htmlComplete && !hasMeta) {
    issues.push({
      id: 'meta-description',
      priority: 'high',
      status: 'open',
      title: 'Meta description missing on homepage',
      description: 'The fetched homepage HTML had no nonempty meta description.',
      impact: 'A concise description gives search engines an additional source for snippets.',
      timeEstimateMinutes: 5,
      howToFix: [
        `Open your CMS or HTML editor for ${domain}`,
        'Add <meta name="description" content="Your description here"> to <head>',
        'Write 150-160 characters including your main keyword',
        'Re-run this audit to verify',
      ],
      isLocked: false,
    });
  }

  if (htmlComplete && !title) {
    issues.push({
      id: 'missing-title',
      priority: 'high',
      status: 'open',
      title: 'Homepage title is missing',
      description: 'The fetched homepage HTML had no nonempty title element.',
      impact: 'A page title helps visitors and search engines identify the page.',
      timeEstimateMinutes: 5,
      howToFix: ['Add a descriptive title element in the homepage HTML head.', 'Run a fresh scan and confirm the title appears under scan evidence.'],
      isLocked: false,
    });
  }

  if (lcpMs !== null && lcpMs > 2500) {
    issues.push({
      id: 'performance',
      priority: 'high',
      status: 'open',
      title: 'Slow largest contentful paint in the mobile lab test',
      description: `PageSpeed Insights measured LCP at ${(lcpMs / 1000).toFixed(1)} seconds in a mobile lab test. The recommended field threshold is 2.5 seconds.`,
      impact: 'Visitors may wait longer for the main content to appear.',
      timeEstimateMinutes: 20,
      howToFix: [
        'Convert images to WebP format',
        'Enable browser caching',
        'Minify CSS and JavaScript',
        'Use a CDN (Cloudflare free tier)',
        'Remove render-blocking scripts from <head>',
      ],
      isLocked: false,
    });
  }

  if (htmlComplete && !hasOG) {
    issues.push({
      id: 'og-tags',
      priority: 'medium',
      status: 'open',
      title: 'Open Graph title missing',
      description: 'The fetched homepage HTML had no nonempty og:title property.',
      impact: 'Social platforms may choose a fallback title.',
      timeEstimateMinutes: 10,
      howToFix: [
        'Add <meta property="og:title" content="Your Title">',
        'Add <meta property="og:description" content="Your description">',
        'Add <meta property="og:image" content="https://yoursite.com/og.png">',
        'Test the link preview on the platforms you use',
      ],
      isLocked: true,
    });
  }

  if (htmlComplete && !hasSchema) {
    issues.push({
      id: 'schema',
      priority: 'medium',
      status: 'open',
      title: 'No JSON-LD detected in the fetched homepage',
      description: 'The fetched HTML contained no JSON-LD script. If a supported structured-data type fits this page, add the relevant markup and verify it before rescanning.',
      impact: 'Relevant supported markup can help search engines understand the page.',
      timeEstimateMinutes: 15,
      howToFix: [
        'Add JSON-LD schema markup to your page <head>',
        'Start with Organization or WebSite schema',
        'Use Google Rich Results Test to verify',
        'Add only types relevant to the visible page content',
      ],
      isLocked: true,
    });
  }

  if (htmlComplete && !hasH1) {
    issues.push({
      id: 'missing-h1',
      priority: 'medium',
      status: 'open',
      title: 'No readable H1 heading found on homepage',
      description: 'The fetched homepage HTML contained no readable H1 text or image alt text.',
      impact: 'A clear main heading makes the page easier to navigate.',
      timeEstimateMinutes: 5,
      howToFix: [
        'Give the main heading a clear label that describes this page',
        'Include your primary target keyword naturally in the H1 text',
        'Keep it under 70 characters for clean rendering',
        'Make it descriptive of the value visitors get',
        'Do not use an image instead of text for your H1',
      ],
      isLocked: true,
    });
  }


  if (hasH1 && h1Count > 1) {
    issues.push({
      id: 'duplicate-h1',
      priority: 'medium',
      status: 'open',
      title: 'Multiple H1 tags found',
      description: `Your page has ${h1Count} <h1> tags. While HTML5 allows multiple H1s, SEO best practice is exactly one H1 per page to indicate the primary topic.`,
      impact: 'Check that the heading hierarchy clearly presents the main topic.',
      timeEstimateMinutes: 10,
      howToFix: [
        'Identify the secondary <h1> tags in your HTML',
        'Change them to <h2> or <h3> tags depending on hierarchy',
        'Ensure the single remaining <h1> has your primary keyword'
      ],
      isLocked: false,
    });
  }

  if (title && (title.length > 60 || title.length < 30)) {
    issues.push({
      id: 'title-length',
      priority: 'low',
      status: 'open',
      title: `Review title length (${title.length} characters)`,
      description: `This title falls outside the checklist’s suggested range. Review readability and whether it accurately describes the page.`,
      impact: 'Long titles can be truncated. A short title can still be clear.',
      timeEstimateMinutes: 5,
      howToFix: [
        'Check the search preview and trim repeated wording only if needed',
        'Put primary keyword near the beginning',
      ],
      isLocked: false,
    });
  }

  if (metaDesc.length > 0 && (metaDesc.length < 70 || metaDesc.length > 160)) {
    issues.push({
      id: 'meta-desc-length',
      priority: 'low',
      status: 'open',
      title: `Suboptimal Meta Description (${metaDesc.length} chars)`,
      description: `This description falls outside the checklist’s suggested range. Review whether the first part clearly summarizes the page.`,
      impact: 'Missed opportunity to stand out in search results',
      timeEstimateMinutes: 5,
      howToFix: [
        'Lead with the specific benefit and remove repeated wording',
        'Include a clear call-to-action',
      ],
      isLocked: false,
    });
  }

  if (brokenLinks.length > 0) {
    issues.push({
      id: 'broken-links',
      priority: 'high',
      status: 'open',
      title: `${brokenLinks.length} Broken Internal Link(s) Found`,
      description: `Sampled internal links returning 404 or 410: ${brokenLinks.map(({ url, status }) => `${url} (${status})`).join(', ')}.`,
      affectedPages: brokenLinks.map(({ url }) => url),
      impact: 'Loss of PageRank flow and poor user experience',
      timeEstimateMinutes: 15,
      howToFix: [
        'Locate the broken links in your content or navigation',
        'Update them to point to live pages',
        'Or remove the links entirely',
      ],
      isLocked: false,
    });
  }

  if(cls!==null && cls>0.1){
    issues.push({id:'layout-shift',priority:cls>0.25?'high':'medium',status:'open',isLocked:false,
      title:'Reduce mobile layout shifts',description:'Mobile lab CLS measured '+cls.toFixed(3)+'. Review shifts above 0.10 in repeated tests.',
      impact:'Unexpected movement can cause visitors to tap the wrong control.',timeEstimateMinutes:30,
      howToFix:['Record a mobile load in DevTools Performance and inspect Layout Shifts.','Reserve space for images, embeds and banners before they load.','Repeat the mobile test and compare with real-user data when available.']});
  }
  const rank:Record<string,number>={high:0,medium:1,low:2};
  issues.sort((a,b)=>(rank[a.priority]??3)-(rank[b.priority]??3));
  const measuredLinks=brokenLinks.length>0 || (linkResults.length>0 && linkResults.every(l=>l.status!==null&&l.status>=200&&l.status<400));
  const checks:{group:string;label:string;max:number;loss:number|null}[]=[];
  function check(group:string,label:string,max:number,known:boolean,id:string,loss=max){
    checks.push({group,label,max,loss:known?(issues.some(i=>i.id===id)?loss:0):null});
  }
  check('Technical SEO','Sampled links without 404 or 410',15,measuredLinks,'broken-links');
  check('Technical SEO','Open Graph title present',5,htmlComplete||hasOG,'og-tags');
  check('Technical SEO','JSON-LD script present',5,htmlComplete||hasSchema,'schema');
  check('Content','Title present',10,htmlComplete||!!title,'missing-title');
  check('Content','Description present',8,htmlComplete||hasMeta,'meta-description');
  check('Content','Readable main heading',7,htmlComplete||hasH1,'missing-h1');
  check('Indexing','No blocking robots meta',20,htmlComplete||issues.some(i=>i.id==='index-directive'),'index-directive');
  check('Indexing','Canonical declared',5,htmlComplete||!!canonical,'canonical-review');
  check('Performance','Mobile LCP up to 2.5 s',15,lcpMs!==null,'performance',lcpMs!==null&&lcpMs>4000?15:7);
  check('Performance','Mobile CLS up to 0.10',10,cls!==null,'layout-shift',cls!==null&&cls>0.25?10:5);
  const points=checks.reduce((n,c)=>n+(c.loss===null?0:c.max-c.loss),0);
  const measured=checks.reduce((n,c)=>n+(c.loss===null?0:c.max),0);
  const finalScore=points;
  const breakdown={checks,points,measured,complete:htmlComplete&&measured===100};
  const lastScanned = new Date().toISOString();

  const roadmap = issues.map((issue, index) => ({
    issueId: issue.id,
    order: index + 1,
    isLocked: issue.isLocked,
  }));

  return {
    domain,
    score: finalScore,
    scoreComplete:breakdown.complete,
    scoreHistory: breakdown.complete?[{ date: lastScanned, score: finalScore }]:[],
    lastScanned,
    estimatedTrafficLoss: { min: 0, max: 0 },
    confidence: 'Low',
    categories: [],
    issues: issues.map((issue) => ({
      ...issue,
      category: 'Homepage checks',
      trafficImpact: { min: 0, max: 0 },
      // Preserve the legacy shape for saved audits and shared components.
      serpBefore: { url: pageUrl, title: pageTitle, description: metaDesc },
      serpAfter: { url: pageUrl, title: pageTitle, description: metaDesc },
    })),
    roadmap,
    competitors: [],
    evidence: {
      breakdown,
      pageUrl,
      htmlComplete,
      title,
      metaDescription: metaDesc,
      canonical,
      h1Count,
      hasOpenGraphTitle: hasOG,
      hasJsonLd: hasSchema,
      robots,
      performanceScore: perfScore,
      labLcpSeconds: lcpMs === null ? null : +(lcpMs / 1000).toFixed(2),
      labCls: cls === null ? null : +cls.toFixed(3),
      links: linkResults,
    } satisfies HomepageAuditEvidence,
    _raw: {
      performanceScore: perfScore,
      hasMetaDescription: hasMeta,
      canonicalUrl: canonical,
      pageTitle,
      hasH1,
      hasOG,
      hasSchema,
      htmlBytes: html.length,
      lcpSeconds: lcpMs === null ? null : +(lcpMs / 1000).toFixed(2),
      cls: cls === null ? null : +cls.toFixed(3),
      psiAvailable: perfScore !== null || lcpMs !== null || cls !== null,
    },
  };
}
