import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {activeClickSites,clickReportPeriod,legacyClickCapture,reconcileClickAggregates} from "./lib/click-reconciliation.mjs";
import {loadAffiliateTypescript as load} from "./lib/load-affiliate-typescript.mjs";
const {shouldRecordCjClick}=load("../../lib/cj-click-traffic.ts");
const {commercePage}=load("../../lib/commerce-events.ts");

const realRequest = (headers={},method="GET") => new Request("https://baby.madabase.com/go/cj/verified-product",{method,headers:{"user-agent":"Mozilla/5.0 Safari/537.36",...headers}});
assert.equal(shouldRecordCjClick(realRequest()),true,"A direct GET remains a raw redirect request; it is not automatically a qualified content session.");
assert.equal(shouldRecordCjClick(realRequest({},"HEAD")),false,"Health/link HEAD requests must not create click records.");
for(const headers of [{purpose:"prefetch"},{"sec-purpose":"prefetch;prerender"},{"x-purpose":"preview"},{"x-moz":"prefetch"},{"next-router-prefetch":"1"},{"x-middleware-prefetch":"1"},{"user-agent":"Googlebot/2.1"},{referer:"https://baby.madabase.com/reviews/example?madabase-qa=1"}]) assert.equal(shouldRecordCjClick(realRequest(headers)),false,JSON.stringify(headers));
assert.equal(shouldRecordCjClick(realRequest({"sec-fetch-mode":"navigate","sec-fetch-user":"?1",referer:"https://baby.madabase.com/reviews/example"})),true);
assert.equal(shouldRecordCjClick(new Request("http://baby.localhost/go/cj/verified-product")),false);
assert.equal(shouldRecordCjClick(new Request("https://baby.madabase.com/go/cj/verified-product?madabase-qa=1")),false);
// Exercise the installed Next.js HEAD-to-GET dispatch without a database,
// merchant request or production event.
const require = createRequire(import.meta.url);
const {autoImplementMethods} = require("next/dist/server/route-modules/app-route/helpers/auto-implement-methods.js");
let recorded = 0;
const methods = autoImplementMethods({GET:async request=>{
  if (shouldRecordCjClick(request)) recorded++;
  return new Response(null,{status:302,headers:{location:"/local-merchant-fixture"}});
}});
assert.equal((await methods.HEAD(realRequest({},"HEAD"))).status,302);
assert.equal(recorded,0);
assert.equal((await methods.GET(realRequest({"sec-purpose":"prefetch"}))).status,302);
assert.equal(recorded,0);
assert.equal((await methods.GET(realRequest())).status,302);
assert.equal(recorded,1);

const pathCases=["/guides/example","/reviews/example","/best/example","/tools/example","/compatibility/example","/categories/example","/products/example","/en-gb/guides/example","/en-ca/reviews/example","/de-de/best/example","/nl-nl/guides/example/","/","/go/cj/example","/search?q=x","/guides/a?email=private","/unknown/example","/guides/../example"];
for(const path of pathCases) assert.equal(legacyClickCapture({path,position:"article"})==="browser_button",Boolean(commercePage(path)),`Route contract drift: ${path}`);
assert.equal(legacyClickCapture({path:"/go/cj/example",position:"article"}),"cj_redirect");
assert.equal(legacyClickCapture({path:"/reviews/example",position:"cj-redirect"}),"cj_redirect");

const cjRows=[6,3,2,2].map((clicks,i)=>({site:"baby",path:`/go/cj/product-${i}`,position:"cj-redirect",clicks}));
const before=reconcileClickAggregates(cjRows,[{site:"baby",eventType:"cta_view",events:50}]);
assert.deepEqual(before.totals,{legacyBrowserButtonEvents:0,cjRedirectRequests:13,otherLegacyRecords:0,measuredButtonSessionRecords:0});
const mixed=reconcileClickAggregates([...cjRows,{site:"network",path:"/guides/example",position:"article",clicks:3},{site:"baby",path:"/",position:"legacy-home",clicks:2},{site:"style",path:"/guides/example",position:"article",clicks:999}],[{site:"network",eventType:"affiliate_click",events:2},{site:"style",eventType:"affiliate_click",events:999}]);
assert.deepEqual(mixed.totals,{legacyBrowserButtonEvents:3,cjRedirectRequests:13,otherLegacyRecords:2,measuredButtonSessionRecords:2},"Repeated raw clicks and deduplicated session records retain their own units.");
assert.deepEqual(mixed.bySite.map(x=>x.site),activeClickSites);
assert.deepEqual(reconcileClickAggregates([],[]).totals,{legacyBrowserButtonEvents:0,cjRedirectRequests:0,otherLegacyRecords:0,measuredButtonSessionRecords:0});
assert.throws(()=>reconcileClickAggregates([{...cjRows[0],clicks:-1}],[]));

assert.deepEqual(clickReportPeriod({start:"2026-11-03T00:00:00+08:00",end:"2026-11-10T00:00:00+08:00"}),{start:"2026-11-02T16:00:00.000Z",end:"2026-11-09T16:00:00.000Z",endExclusive:true});
assert.deepEqual(clickReportPeriod({days:1,now:new Date("2026-11-10T03:00:00Z")}),{start:"2026-11-09T03:00:00.000Z",end:"2026-11-10T03:00:00.000Z",endExclusive:true});
for(const input of [{start:"2026-11-03T00:00:00Z"},{start:"2026-11-03",end:"2026-11-10"},{start:"2026-11-10T00:00:00Z",end:"2026-11-03T00:00:00Z"},{start:"invalidZ",end:"2026-11-10T00:00:00Z"},{days:7.5},{days:0},{days:366}]) assert.throws(()=>clickReportPeriod(input));
console.log(JSON.stringify({passed:true,headAndPrefetchExcluded:true,nextHeadDispatchChecked:true,directRedirectsRemainRaw:true,qaAndBotsExcluded:true,rawVsSessionUnitsPreserved:true,retiredSitesExcluded:true,absoluteUtcWindows:true,routeContractChecked:pathCases.length},null,2));
