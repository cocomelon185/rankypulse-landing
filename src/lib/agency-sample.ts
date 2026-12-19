import { createAuditPdf } from "./export-pdf";
export function createAgencySample(branding?: { agencyName: string; primaryColor: string }) {
  return createAuditPdf({
    domain:"rankypulse.com", title:"Website review", scannedAt:"18 Dec 2026",
    scope:"Historical observation of one fetched homepage and five sampled same-origin links. Pricing inconsistency was identified separately through manual review.",
    score:100, sampleLabel:"SAMPLE AGENCY | Illustrative branding and historical observations",
    evidence:["Homepage title: RankyPulse — Free SEO Audit & Fix Tool","One H1 element observed","Canonical, Open Graph title and JSON-LD present","No robots meta tag observed in fetched HTML","Five sampled links returned HTTP 200: /pricing, /auth/signin, /audit, /audit-methodology, /blog","Mobile performance, LCP and CLS: Unavailable"],
    findings:[{title:"Align public pricing",detail:"Manual review: homepage advertised $19 and $49 while pricing advertised $9 and $29. This is a historical finding, not a claim about current pricing.",priority:"high",pages:["https://rankypulse.com/","https://rankypulse.com/pricing"],recommendations:["Confirm the amounts charged and publish consistent purchase terms.","Repeat the mobile lab measurement when available."]}]
  },branding ?? {agencyName:"Northline Studio",primaryColor:"#006e65"});
}
