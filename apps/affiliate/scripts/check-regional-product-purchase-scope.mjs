import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import Module, { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { loadAffiliateTypescript as load } from "./lib/load-affiliate-typescript.mjs";

// Render the real two route templates with real current catalog/market data.
// Browser widgets and the leaf CTA renderer are substituted with visible HTML
// markers; this tests CTA reachability and ordering, not browser interaction.
const require = createRequire(import.meta.url);
const affiliateRoot = fileURLToPath(new URL("../", import.meta.url));
require.extensions[".tsx"] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
}).outputText, filename);
const nil = () => null;
const element = React.createElement;
const button = ({ offer, position }) => element("a", { href: offer.url, "data-regional-test-cta": position }, offer.label);
const buttonGroup = ({ product, limit = 2, position }) => element(React.Fragment, null,
  product.offers.slice(0, limit).map((offer, index) => element(button, { offer, position, key: index })));
const componentStubs = {
  AffiliateButton: { AffiliateButton: button, AffiliateButtonGroup: buttonGroup },
  NetworkContent: { NetworkComparison: nil, NetworkReview: () => element("a", { href: "https://www.amazon.com/", "data-regional-test-cta": "unsafe-network-review-fallback" }, "Unsafe fallback marker"), NetworkDecisionTable: nil, NetworkSources: ({ sources }) => element("ul", null, sources.map((source) => element("li", { key: source.url }, element("a", { href: source.url }, source.name)))) },
  NetworkHome: { NetworkHome: () => element("div", { "data-network-home-test-branch": "true" }), NetworkCategory: nil },
  NetworkJourney: { NetworkContinuation: nil, NetworkPageLead: nil, NetworkRegionalScope: nil },
  AmazonCreatorsListing: { AmazonListingFreshness: nil },
  JsonLd: { JsonLd: nil },
  ComparisonStart: { ComparisonStart: nil },
  GuideTaskPaths: { GuideTaskPaths: nil },
  GuideTaskAlternative: { GuideTaskAlternative: nil },
  GuideMerchant21Routes: { GuideMerchant21Routes: nil },
  GuideMerchant22Routes: { GuideMerchant22Routes: nil },
  Calculator: { CalculatorTool: nil },
  CompatibilityPlanner: { CompatibilityPlanner: nil },
  DecisionReference: { DecisionReference: nil },
  DecisionWorkedExamples: { DecisionWorkedExamples: nil },
};
const originalLoad = Module._load;
Module._load = function(request, parent, isMain) {
  if (request === "next/link") return { __esModule: true, default: ({ children, ...props }) => element("a", props, children) };
  if (request === "next/image") return { __esModule: true, default: nil };
  const resolved = request.startsWith("@/") ? path.join(affiliateRoot, request.slice(2)) : request;
  if ((resolved.startsWith(".") && parent?.filename?.includes("/components/")) || resolved.startsWith(path.join(affiliateRoot, "components/"))) {
    const name = path.basename(resolved).replace(/\.tsx$/, "");
    if (componentStubs[name]) return componentStubs[name];
  }
  return originalLoad.call(this, resolved, parent, isMain);
};

const { LocalizedMarketContent, MarketHome } = load("../../components/MarketExperience.tsx");
const { localizedMarketPages } = load("../../lib/market-content.ts");
const { markets } = load("../../lib/markets.ts");
const { sites } = load("../../lib/sites.ts");
const { findProduct } = load("../../lib/content.ts");
const pages = localizedMarketPages.filter((page) => page.primaryProductSlug && (page.indexStatus === "qualified" || (page.site === "smarthome" && page.route === "guides" && page.slug === "aqara-hub-m3-matter-thread-setup")));
assert.equal(pages.length, 5, "The current curated cohort plus exact compatibility M3 setup route changed; review the denominator before accepting this check.");
const m3Setup = pages.find((page) => page.slug === "aqara-hub-m3-matter-thread-setup");
assert.equal(m3Setup.indexStatus, "compatibility");
const rows = [];
const languageMarkers = { gb: "local offer not verified", ca: "local offer not verified", de: "lokales Angebot nicht verifiziert", nl: "lokaal aanbod niet geverifieerd" };
for (const page of pages) for (const market of Object.values(markets)) {
  const html = renderToStaticMarkup(element(LocalizedMarketContent, { site: sites[page.site], market, page, variant: page.variants[market.key] }));
  const marker = html.indexOf('data-regional-product-reference="true"');
  assert.ok(marker >= 0, `Missing reference scope: ${page.site}/${market.key}/${page.slug}`);
  assert.ok(html.includes(languageMarkers[market.key]));
  assert.match(html, /OneLink/);
  assert.ok(html.includes(`href="/${page.route}/${page.slug}"`), "Keep the explicit original-US-reference route.");
  const cta = html.indexOf("data-regional-test-cta=");
  if (page.commercePausedReason) {
    assert.equal(cta, -1, `A paused regional reference still reaches a CTA: ${page.site}/${market.key}`);
    assert.match(html, /data-commerce-paused="true"/);
    assert.doesNotMatch(html, /href="https:\/\/(?:www\.)?amazon\.[^"]+/);
  } else {
    assert.ok(cta > marker, `Scope must precede the actual CTA: ${page.site}/${market.key}`);
    const label = market.key === "de" ? "ASIN der US-Recherche" : market.key === "nl" ? "ASIN van het Amerikaanse onderzoek" : "US research ASIN";
    assert.ok(html.includes(label), "The original ASIN is a US reference, not a verified local identity.");
  }
  rows.push({ site: page.site, route: page.route, slug: page.slug, indexStatus: page.indexStatus, market: market.key, paused: Boolean(page.commercePausedReason), cta: cta >= 0, scopeBeforeCta: cta < 0 || marker < cta });
}

// Exercise the separate family-decision panel and prove a pause defeats even
// an otherwise complete family identity/offer. These are local fixtures only.
let familyCases = 0;
for (const siteKey of ["smarthome", "homeoffice"]) {
  const page = pages.find((item) => item.site === siteKey);
  const product = findProduct(siteKey, page.primaryProductSlug);
  const fixture = { ...page, commerceProductSlug: undefined, commerceFamilyAsin: product.asin, commerceFamilyProductSlug: "regional-scope-regression-fixture", commerceFamilyTitle: product.name, decisionPurchase: { asin: product.asin, model: product.name, qualifies: "Local fixture only", stop: "Do not publish this fixture", keep: "Keep the existing setup" } };
  for (const market of Object.values(markets)) {
    const html = renderToStaticMarkup(element(LocalizedMarketContent, { site: sites[siteKey], market, page: fixture, variant: fixture.variants[market.key] }));
    const marker = html.indexOf('data-regional-product-reference="true"');
    const cta = html.indexOf("data-regional-test-cta=");
    if (fixture.commercePausedReason) assert.equal(cta, -1, "Paused content must not resurrect a family CTA.");
    else assert.ok(marker >= 0 && cta > marker, "Family CTA needs the same preceding regional boundary.");
    familyCases++;
  }
}

for (const market of Object.values(markets)) {
  const html = renderToStaticMarkup(element(MarketHome, { site: sites.network, market }));
  assert.equal(html.includes('data-network-home-test-branch="true"'), ["gb", "ca"].includes(market.key), "German/Dutch Network homes use the complete existing local-language home.");
}
console.log(JSON.stringify({ passed: true, productReferenceVariants: rows.length, pausedVariantsWithoutCta: rows.filter((row) => row.paused).length, activeVariantsWithPrecedingScope: rows.filter((row) => !row.paused).length, familyCases, localizedNetworkHomeBranches: 4, rows, scope: "Actual template SSR with current runtime data, substituted leaf UI/CTA widgets; not browser, live merchant, indexing or deployment acceptance." }, null, 2));
