import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { loadAffiliateTypescript as load } from "./lib/load-affiliate-typescript.mjs";

const repair = load("../../lib/audit-network-office-repairs.ts");
const listing = load("../../lib/product-listing-display.ts");
const { findAmazonOfferBlock } = load("../../lib/amazon-offer-blocks.ts");
const { applySiteAffiliateTracking } = load("../../lib/affiliate-tracking.ts");
const evidence = new URL("../reports/full-content-screen-2026-12-01/", import.meta.url);
const inventory = JSON.parse(fs.readFileSync(new URL("source-inventory.json", evidence), "utf8")).pages;
const markets = JSON.parse(fs.readFileSync(new URL("network-office-locale-review-input.json", evidence), "utf8"));
const content = (site, kind, slug) => {
  const match = inventory.find((page) => page.site === site && page.kind === kind && page.slug === slug);
  assert.ok(match?.content, `Missing audited fixture: ${site}/${kind}/${slug}`);
  return match.content;
};
const freeze = (value) => {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(freeze);
  }
  return value;
};
const originalUrl = "https://www.urevo.com/products/urevo-spacewalk-e1l-treadmill";
const manualUrl = "https://www.urevo.com/pages/product-manual";
const results = [];
function check(name, run) { run(); results.push(name); }

check("Rejected listing identity remains blocked through the real tracking transform", () => {
  const flex = freeze(content("homeoffice", "reviews", "flexispot-e7-mini-standing-desk"));
  assert.equal(flex.asin, "B0F9X3FDYY");
  assert.equal(findAmazonOfferBlock(flex)?.status, "identity-drift");
  assert.match(listing.safeProductListingReference(flex), /rejected/i);
  const display = listing.productSpecificationEntriesForDisplay(flex);
  assert.ok(!display.some(([label]) => label === "ASIN"));
  assert.ok(display.some(([label, value]) => /Rejected historical/.test(label) && /B0F9X3FDYY/.test(value) && /different product/.test(value)));
  assert.equal(flex.specs.ASIN, "B0F9X3FDYY");
  const tracked = applySiteAffiliateTracking({ ...flex, offers: [{ merchant: "Amazon US", url: "https://www.amazon.com/dp/B0F9X3FDYY", label: "Unsafe old offer fixture", priceNote: "Regression fixture only" }] });
  assert.deepEqual(tracked.offers, []);
  assert.equal(findAmazonOfferBlock(tracked)?.status, "identity-drift");
  const ergear = content("homeoffice", "reviews", "ergear-48x24-electric-standing-desk");
  assert.equal(listing.hasRejectedListingIdentity(ergear), false);
  assert.equal(listing.safeProductListingReference(ergear), `ASIN ${ergear.asin}`);
  assert.deepEqual(listing.productSpecificationEntriesForDisplay(ergear), Object.entries(ergear.specs));
});

check("UREVO keeps machine identity, US specifications, dated offers and model conflict", () => {
  const input = freeze(content("homeoffice", "reviews", "urevo-smart-walking-pad"));
  const output = repair.repairNetworkOfficeProduct(input);
  assert.equal(output.asin, input.asin);
  assert.equal(output.specs, input.specs);
  assert.equal(output.offers, input.offers);
  assert.equal(output.purchaseAlternatives, input.purchaseAlternatives);
  assert.ok(!output.sources.some((source) => source.url === originalUrl));
  assert.ok(output.sources.some((source) => source.url === manualUrl));
  assert.ok(output.sources.some((source) => /V4\.0/i.test(source.url)));
  const boundary = output.editorialSections.find((section) => section.heading === "Match URTM041 before ordering").body;
  assert.match(boundary, /URTM025\/URTM026/);
  assert.match(boundary, /Pro.*do not describe/s);
  assert.ok(!/product page links a version 4\.0/.test(JSON.stringify(output)));
  assert.deepEqual(repair.repairNetworkOfficeProduct(output), output);
});

check("Both exact-market references repair all eight variants without inventing offers or identities", () => {
  assert.equal(markets.length, 2);
  for (const input of markets.map(freeze)) {
    const output = repair.repairNetworkOfficeMarketPage(input);
    assert.ok(output.commercePausedReason?.length > 50);
    for (const key of ["primaryProductSlug", "commerceProductSlug", "commerceFamilyAsin", "relatedPaths"]) assert.equal(output[key], input[key]);
    for (const key of ["gb", "ca", "de", "nl"]) {
      assert.ok(output.variants[key].sections.length >= 3);
      assert.equal(output.variants[key].sections.length, input.variants[key].sections.length);
      assert.ok(output.variants[key].checkoutChecks.length >= 4);
    }
    assert.deepEqual(repair.repairNetworkOfficeMarketPage(output), output);
  }
  const urevo = repair.repairNetworkOfficeMarketPage(markets.find((page) => page.site === "homeoffice"));
  const uk = JSON.stringify(urevo.variants.gb);
  assert.doesNotMatch(uk, /46\.8|35\.5|five-inch|\b5-inch/);
  assert.match(uk, /42\.1/);
  assert.match(uk, /not a measured step-up/);
  assert.match(uk, /110–120 V/);
  assert.match(uk, /230 V UK/);
  assert.ok(!urevo.sourceLinks.some((source) => source.url === originalUrl));
  const be67 = repair.repairNetworkOfficeMarketPage(markets.find((page) => page.site === "network"));
  assert.doesNotMatch(be67.variants.de.title, /Test/);
  assert.match(be67.variants.gb.sections[0].body, /does not establish a UK version or package/);
  assert.match(be67.variants.de.sections[0].body, /weder ein verfügbares EU-Modell/);
});

check("The M6 branch adds an exact Apple source without deleting older model branches", () => {
  const input = freeze(content("homeoffice", "guides", "macbook-dual-monitor-dock-chip-compatibility-guide"));
  const output = repair.repairNetworkOfficeGuide(input);
  assert.deepEqual(output.comparisonTable.rows.filter((row) => row.label !== "Base M6 MacBook Pro"), input.comparisonTable.rows);
  const rows = output.comparisonTable.rows.filter((row) => row.label === "Base M6 MacBook Pro");
  assert.equal(rows.length, 1);
  assert.match(rows[0].values[0], /Two external.*built-in/);
  assert.match(rows[0].values[1], /closing the lid does not add capacity/);
  assert.ok(output.sources.some((source) => source.url === "https://support.apple.com/en-us/149456"));
  assert.equal(output.sources.length, input.sources.length + 1);
  assert.deepEqual(repair.repairNetworkOfficeGuide(output), output);
});

check("Fellowes retains the applicable North American instructions and never substitutes 4606004", () => {
  const input = freeze(content("homeoffice", "guides", "office-paper-shredders-vs-alternatives"));
  const output = repair.repairNetworkOfficeGuide(input);
  assert.ok(!output.sources.some((source) => /2019_Shredder_60Cs/.test(source.url)));
  assert.ok(output.sources.some((source) => /60Cs_406853_RevE_3L_NA/.test(source.url)));
  assert.ok(!output.sources.some((source) => /Sell%20Sheet-Powershred/.test(source.url)));
  assert.match(output.sections.find((section) => section.heading === "A separate manual-feed option for a small recurring pile").body, /historical sheet is no longer available/);
  assert.deepEqual(output.sections.filter((section) => section.heading !== "A separate manual-feed option for a small recurring pile"), input.sections.filter((section) => section.heading !== "A separate manual-feed option for a small recurring pile"));
  assert.equal(output.sources.length, input.sources.length - 1);
});

check("Historical Microsoft context cannot be mistaken for modern device certification", () => {
  const input = freeze(content("network", "guides", "usb-print-servers-buying-guide"));
  const output = repair.repairNetworkOfficeGuide(input);
  assert.ok(!output.sources.some((source) => /install-standard-tcp-ip-printer-port/.test(source.url)));
  const microsoft = output.sources.find((source) => /learn\.microsoft\.com/.test(source.url));
  assert.match(microsoft.url, /standard-port-monitor-for-tcpip$/);
  assert.match(microsoft.note, /Windows Server 2003/);
  assert.match(microsoft.note, /not PM1115U2 instructions/);
  assert.ok(output.sources.some((source) => /PM1115U2_usermanual\.pdf/.test(source.url)));
  assert.ok(output.sources.some((source) => /pm1115u2-install-windows-10/.test(source.url)));
});

check("Broken contextual sources are removed while exact hardware drawings and manuals remain", () => {
  for (const [slug, removedHost, requiredPatterns] of [
    ["rack-cable-management-panels-buying-guide", "chatsworth.com", [/cablmanager2_datasheet\.pdf/i, /CABLMANAGER2_Diagram\.pdf/]],
    ["network-punch-down-tools-buying-guide", "flukenetworks.com", [/110_Punch_Down_Tool_G116_Data_Sheet\.pdf/, /vcelink\.com\/products\/rj45-punch-down-tool/]],
  ]) {
    const input = freeze(content("network", "guides", slug));
    const output = repair.repairNetworkOfficeGuide(input);
    assert.ok(!output.sources.some((source) => source.url.includes(removedHost)));
    for (const pattern of requiredPatterns) assert.ok(output.sources.some((source) => pattern.test(source.url)));
    assert.equal(output.sections, input.sections);
    assert.equal(output.sources.length, input.sources.length - 1);
  }
});

check("A roundup's own E1L source is repaired as well as product-derived citations", () => {
  const input = content("homeoffice", "best", "best-walking-pad-and-monitor-arm-setup");
  const sourceFixture = freeze({ ...input, sources: [{ name: "Former E1L page", url: originalUrl }] });
  const output = repair.repairNetworkOfficeRoundup(sourceFixture);
  assert.equal(output.sources[0].url, manualUrl);
  assert.equal(output.productSlugs, input.productSlugs);
});

check("Non-target objects keep reference identity and all frozen audited objects remain unchanged", () => {
  const product = freeze(content("network", "reviews", "tp-link-deco-be67-wifi-7-mesh"));
  assert.equal(repair.repairNetworkOfficeProduct(product), product);
  const guide = freeze(content("network", "guides", "deco-be63-vs-be67-vs-be85-buying-guide"));
  assert.equal(repair.repairNetworkOfficeGuide(guide), guide);
  const roundup = freeze(content("homeoffice", "best", "best-standing-desks-for-small-spaces"));
  assert.equal(repair.repairNetworkOfficeRoundup(roundup), roundup);
  const market = freeze({ ...markets[0], route: "guides" });
  assert.equal(repair.repairNetworkOfficeMarketPage(market), market);
});

check("Both affected route templates consume qualified listing display without mutating commerce IDs", () => {
  for (const route of ["reviews", "best"]) {
    const pathname = fileURLToPath(new URL(`../app/${route}/[slug]/page.tsx`, import.meta.url));
    const template = fs.readFileSync(pathname, "utf8");
    assert.match(template, /safeProductListingReference/);
    if (route === "reviews") {
      assert.match(template, /productSpecificationEntriesForDisplay/);
      assert.doesNotMatch(template, /function comparisonListingLabel/);
    } else {
      assert.equal((template.match(/hasRejectedListingIdentity\(product\) \? safeProductListingReference\(product\)/g) ?? []).length, 2);
    }
  }
});

console.log(JSON.stringify({ passed: true, checkGroups: results.length, localizedVariants: 8, groups: results, scope: "Frozen audited runtime objects, actual offer-hold transform and template consumption; no browser, current stock or complete site certification." }, null, 2));
