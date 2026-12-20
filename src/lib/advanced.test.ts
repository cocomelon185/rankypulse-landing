import {test} from "vitest";
import {signals,graph,gaps} from "./advanced";
import {baseline,improvements} from "./progress";
import assert from "node:assert/strict";
test("report evidence, sitemap inventory and incomplete comparisons",()=>{
const a=signals('<main><h1>Marketing guide</h1><p>marketing analytics privacy</p><img src="big.jpg"></main><script type="application/ld+json">{bad}</script>',{lighthouseResult:{audits:{"document-title":{title:"Title",score:1}}}});
assert(a.schema[0].includes('Malformed'));assert(a.imageChecks[0].includes('alt'));assert(a.rendered[0].includes("passed"));assert(a.words<200);
const b=signals('<h1>Marketing analytics tutorial</h1><script type="application/ld+json">{"@context":"https://schema.org","@type":"Product"}</script>');
assert(b.schema.some(x=>x.includes("name")));assert(gaps(a,b)[0].includes("tutorial"));
const g=graph([{url:'https://example.com/',metadata:{advanced:{...a,hash:"ab",chain:["a","b","c"]},outbound_links:["https://example.com/page"]}},{url:'https://example.com/page',metadata:{advanced:{...a,hash:"ab"}}},{url:'https://example.com/guide',metadata:{advanced:b}}],"example.com","<loc>https://example.com/orphan</loc>");
assert(g.orphans.includes('/orphan'));assert(!g.orphans.includes('/page'));assert.equal(g.duplicates.length,1);assert(g.opportunities[0].includes("/guide"));assert(g.issues.some(x=>x.includes("Redirect chain")));
 const old=baseline({lastScanned:"Jan",score:90,evidence:{breakdown:{complete:true},labCls:0.35},issues:[{id:"layout-shift",title:"Layout"}]});
 const current=baseline({lastScanned:"Feb",score:75,evidence:{breakdown:{complete:false}},issues:[]});
 const delta=improvements(current,old);
 assert(delta.some(x=>x.includes("comparison unavailable")));
 assert(!delta.some(x=>x.includes("No longer observed · Layout")));
});