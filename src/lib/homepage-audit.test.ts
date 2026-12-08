import { describe, expect, it } from 'vitest';
import { buildAuditData, extractInternalLinks } from './homepage-audit';

const pageUrl = 'https://www.example.com/landing/';
const healthyHtml = `<!doctype html><html><head>
  <title>A descriptive homepage title for this example site</title>
  <meta content="This homepage description explains what the example site offers and how to get started." data-test="yes" name="description">
  <link href="/landing/" rel="canonical">
  <meta content="Example website" property="og:title">
  <script type="application/ld+json">{"@type":"WebSite"}</script>
</head><body><h1>Example website</h1></body></html>`;

describe('homepage audit evidence', () => {
  it('uses observed metadata and omits invented measurements and comparisons', () => {
    const result = buildAuditData('example.com', healthyHtml, null, [], pageUrl);
    expect(result.issues).toEqual([]);
    expect(result.evidence).toMatchObject({
      pageUrl,
      canonical: '/landing/',
      h1Count: 1,
      hasJsonLd: true,
      performanceScore: null,
      labLcpSeconds: null,
      labCls: null,
    });
    expect(result.scoreHistory).toEqual([{ date: result.lastScanned, score: result.score }]);
    expect(result.estimatedTrafficLoss).toEqual({ min: 0, max: 0 });
    expect(result.competitors).toEqual([]);
    expect(result.categories).toEqual([]);
  });

  it('detects missing fields despite comments or scripts containing example markup', () => {
    const html = `<script>const example = '<h1>fake</h1>'</script>
      <!-- <title>Ignored title</title> -->
      <meta name="description" content=" ">
      <link rel="canonical" href="https://www.example.com/">`;
    const result = buildAuditData('example.com', html, null);
    expect(result.issues.map((issue) => issue.id)).toEqual(expect.arrayContaining([
      'missing-title', 'meta-description', 'missing-h1',
    ]));
    expect(result.issues.every((issue) => issue.trafficImpact.max === 0)).toBe(true);
  });

  it('does not claim missing tags when only part of the document was read', () => {
    const result = buildAuditData('example.com', '<html><head>', null, [], pageUrl, false);
    expect(result.evidence.htmlComplete).toBe(false);
    expect(result.issues).toEqual([]);
  });

  it('reports verified 404 and 410 evidence while preserving skipped and failed measurements', () => {
    const links = [
      { url: 'https://www.example.com/missing', status: 404 },
      { url: 'https://www.example.com/gone', status: 410 },
      { url: 'https://www.example.com/redirect', status: 301 },
      { url: 'https://www.example.com/timeout', status: null },
      { url: 'https://www.example.com/retry', status: 500 },
    ];
    const result = buildAuditData('example.com', healthyHtml, null, links, pageUrl);
    expect(result.evidence.links).toEqual(links);
    expect(result.issues.find((issue) => issue.id === 'broken-links')).toMatchObject({
      affectedPages: links.slice(0, 2).map(({ url }) => url),
    });
  });

  it('uses the final page URL to resolve and deduplicate same-origin links', () => {
    const html = `<a href="help?topic=seo#one">Help</a>
      <a href="help?topic=seo#two">Help</a>
      <a href="//other.example.com/help">Other origin</a>
      <a href="#intro">Jump</a>`;
    expect(extractInternalLinks(html, pageUrl)).toEqual([
      'https://www.example.com/landing/help?topic=seo',
    ]);
  });

  it('uses numeric mobile lab measurements when returned', () => {
    const psi = { lighthouseResult: {
      categories: { performance: { score: 0.72 } },
      audits: {
        'largest-contentful-paint': { numericValue: 3400 },
        'cumulative-layout-shift': { numericValue: 0 },
      },
    } };
    const result = buildAuditData('example.com', healthyHtml, psi, [], pageUrl);
    expect(result.evidence).toMatchObject({ performanceScore: 72, labLcpSeconds: 3.4, labCls: 0 });
    expect(result.issues).toEqual(expect.arrayContaining([expect.objectContaining({ id: 'performance' })]));
  });
});
