import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadAffiliateTypescript } from "./lib/load-affiliate-typescript.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const auditDir = path.join(root, "apps/affiliate/reports/full-content-screen-2026-12-01");
const baseline = JSON.parse(fs.readFileSync(path.join(auditDir, "source-inventory.json"), "utf8"));
const review = JSON.parse(fs.readFileSync(path.join(auditDir, "smarthome-platform-review.json"), "utf8"));
const { repairSmartHomeProduct: productRepair, repairSmartHomeGuide: guideRepair, repairSmartHomeRoundup: roundupRepair } = loadAffiliateTypescript("../../lib/audit-smarthome-repairs.ts");
const expectedMergeUrls = review.confirmedFindings.find((row) => row.id === "SH-02").urls;
assert.equal(expectedMergeUrls.length, 28);
const beforeBySlug = new Map(baseline.pages.filter((row) => row.site === "smarthome").map((row) => [row.slug, row]));
const edited = [];

for (const row of baseline.pages) {
  const repair = row.kind === "reviews" ? productRepair : row.kind === "guides" ? guideRepair : row.kind === "best" ? roundupRepair : undefined;
  if (!repair) continue;
  const before = JSON.stringify(row.content);
  const result = repair(row.content);
  assert.equal(JSON.stringify(row.content), before, `Input not mutated: ${row.url}`);
  assert.deepEqual(repair(result), result, `Idempotent: ${row.url}`);
  if (row.site !== "smarthome") assert.equal(result, row.content, `Other publication untouched: ${row.url}`);
  for (const field of ["site", "slug", "asin", "amazonTitle", "offers", "specs", "purchaseCheck", "purchaseAlternatives", "purchaseFlow", "decisionPurchase", "publicationStatus", "sitemapExcluded", "relatedProducts", "relatedRoundups", "relatedGuides"]) {
    assert.deepEqual(result[field], row.content[field], `Identity, offer and routing preserved (${field}): ${row.url}`);
  }
  if (JSON.stringify(result) !== before) edited.push({ url: row.url, kind: row.kind });
}

for (const url of expectedMergeUrls) {
  const row = baseline.pages.find((item) => item.url === url);
  assert.ok(row, url);
  const result = guideRepair(row.content);
  assert.equal(result.sections.length, row.content.sections.length - 1, `Merge exactly two sections: ${url}`);
  assert.deepEqual(result.sections.slice(1), row.content.sections.slice(2), `Keep remaining information and original-reference scope: ${url}`);
  assert.notEqual(result.sections[0].body, row.content.sections[0].body, `Individually authored opening: ${url}`);
}

// These independently recorded decision limits are why the original paragraphs
// cannot simply be deleted or replaced by a shared generic summary.
const preservedDecisions = [
  ["smart-light-strips-compatibility-and-fit-guide", [/cut-off pieces cannot be reused/i, /supplied adapter and controller/i, /native Matter/i]],
  ["smart-wall-switches-buying-guide", [/two independent single-pole/i, /neutral/i, /three-way/i]],
  ["smart-wall-switches-compatibility-and-fit-guide", [/copper conductors/i, /substitute ground for neutral/i, /qualified installer/i]],
  ["smart-blind-motors-buying-guide", [/solar panel and no hub/i, /nearby Bluetooth/i, /does not|none of these/i]],
  ["whole-home-energy-monitors-buying-guide", [/16 branch sensors/i, /electrician/i, /utility interval data/i]],
  ["whole-home-energy-monitors-vs-alternatives", [/does not provide direct local Home Assistant/i, /Ethernet/i, /plug meter/i]],
  ["indoor-security-cameras-compatibility-and-fit-guide", [/B09Y8TLP25/i, /not the C210P2/i, /children/i, /sleep spaces/i]],
  ["outdoor-security-cameras-buying-guide", [/not a battery, PoE or cellular/i, /adapter dry/i, /four useful views/i]],
  ["outdoor-security-cameras-ownership-cost-and-maintenance", [/1\.9\.3 Build 260521/i, /1\.9\.4 Build 260813/i, /subsequent updates/i, /before formatting/i]],
  ["smart-dimmer-switches-buying-guide", [/main and satellite/i, /120 V \/ 60 Hz/i, /150 W/i, /300 W/i, /traditional companion/i]],
  ["smart-dimmer-switches-compatibility-and-fit-guide", [/required neutral/i, /four-way/i, /another model/i]],
];
for (const [slug, terms] of preservedDecisions) {
  const text = JSON.stringify(guideRepair(beforeBySlug.get(slug).content));
  for (const term of terms) assert.match(text, term, `${slug}: ${term}`);
}

for (const slug of ["govee-wifi-water-leak-detector-3-pack", "x-sense-sws0a41-water-leak-detector-kit"]) {
  const before = beforeBySlug.get(slug).content;
  const result = productRepair(before);
  assert.ok(!result.sources.some((source) => source.url.includes("Manual_SWS0A41_20241025")));
  const manual = result.sources.find((source) => source.url.includes("sws0a-41-user-manual.pdf"));
  assert.match(manual.note, /all 17 physical pages visually read/);
  assert.match(manual.note, /does not establish the selected retail pack count/);
  assert.match(result.sources.find((source) => source.url.includes("x-sense.com/products/")).note, /three-pack selection/);
  assert.deepEqual(result.offers, before.offers, "Do not silently replace the four-pack offer");
}

const p1 = guideRepair(beforeBySlug.get("aqara-p2-vs-p1-door-window-sensor").content);
assert.ok(!p1.sources.some((source) => source.url.endsWith("/door-and-window-sensor-p1/")));
assert.match(JSON.stringify(p1), /lumi\.magnet\.ac01/);
assert.match(p1.quickAnswer, /does not establish P1's current regional hub support/);
assert.match(p1.sections.map((section) => section.body).join(" "), /without a home hub/);

const midea = guideRepair(beforeBySlug.get("smart-dehumidifiers-buying-guide").content);
assert.ok(midea.sources.some((source) => source.url.includes("4512369")));
assert.ok(!midea.sources.some((source) => source.url.includes("2370988")));
assert.match(JSON.stringify(midea), /20\.16 pints\/day/);
assert.match(JSON.stringify(midea), /HFC-32/);
assert.match(JSON.stringify(midea), /not listed as Most Efficient/);
assert.match(JSON.stringify(midea), /Match the supplied model and refrigerant label/);

const blind = guideRepair(beforeBySlug.get("smart-blind-motor-hub-local-control-guide").content);
const manualRoute = blind.sections.find((section) => section.heading === "Preserve and check the manual route");
assert.ok(manualRoute.body.endsWith("."));
assert.match(manualRoute.body, /does not establish a fixed charging interval/);

const { searchOpportunities } = loadAffiliateTypescript("../../lib/search-opportunities.ts");
const bolt = searchOpportunities.find((row) => row.site === "smarthome" && row.kind === "product" && row.slug === "ultraloq-bolt-se-smart-lock");
assert.match(bolt.answer, /do not run simultaneously/);
assert.doesNotMatch(bolt.answer, /technology variants/);
assert.match(bolt.answer, /not evidence of two separate hardware variants/);
assert.equal(edited.filter((row) => row.kind === "guides").length, 31);
assert.equal(edited.filter((row) => row.kind === "reviews").length, 3);
assert.equal(edited.filter((row) => row.kind === "best").length, 0);

let runtimeChecks;
if (process.argv.includes("--runtime")) {
  const { findProduct, findGuide } = loadAffiliateTypescript("../../lib/content.ts");
  const { conciseReaderCopy } = loadAffiliateTypescript("../../lib/reader-copy.ts");
  for (const url of expectedMergeUrls) {
    const before = baseline.pages.find((item) => item.url === url).content;
    const expected = guideRepair(before);
    const actual = findGuide("smarthome", before.slug);
    assert.ok(actual, `Final runtime contains ${url}`);
    assert.deepEqual(actual.sections[0], {
      heading: expected.sections[0].heading,
      body: conciseReaderCopy(expected.sections[0].body),
    }, `Final enrichment preserves the individually rewritten opener: ${url}`);
    assert.equal(actual.sections.length, expected.sections.length, `Final enrichment does not re-add the duplicated section: ${url}`);
  }
  for (const slug of ["govee-wifi-water-leak-detector-3-pack", "x-sense-sws0a41-water-leak-detector-kit"]) {
    const actual = findProduct("smarthome", slug);
    const manual = actual.sources.find((source) => source.url.includes("sws0a-41-user-manual.pdf"));
    assert.match(manual.note, /all 17 physical pages visually read/);
    assert.ok(!actual.sources.some((source) => source.url.includes("Manual_SWS0A41_20241025")));
    assert.match(actual.sources.find((source) => source.url.includes("x-sense.com/products/")).note, /three-pack selection/);
  }
  const actualP1 = findGuide("smarthome", "aqara-p2-vs-p1-door-window-sensor");
  assert.ok(!actualP1.sources.some((source) => source.url.endsWith("/door-and-window-sensor-p1/")));
  assert.match(JSON.stringify(actualP1), /lumi\.magnet\.ac01/);
  assert.match(actualP1.quickAnswer, /does not establish P1's current regional hub support/);
  const actualMidea = findGuide("smarthome", "smart-dehumidifiers-buying-guide");
  assert.ok(actualMidea.sources.some((source) => source.url.includes("4512369")));
  assert.ok(!actualMidea.sources.some((source) => source.url.includes("2370988")));
  assert.match(actualMidea.sections.find((section) => section.heading === "Use certified capacity, not only square feet").body, /not listed as Most Efficient/);
  const actualBlind = findGuide("smarthome", "smart-blind-motor-hub-local-control-guide");
  assert.match(actualBlind.sections.find((section) => section.heading === "Preserve and check the manual route").body, /does not establish a fixed charging interval/);
  assert.match(JSON.stringify(findProduct("smarthome", "ultraloq-bolt-se-smart-lock").sources), /not evidence of two separate hardware variants/);
  runtimeChecks = { mergedOpeners: 28, exactSourceAndIdentityCases: 6 };
}

console.log(JSON.stringify({ ok: true, baselinePages: baseline.pages.length, mergedGuideOpeners: expectedMergeUrls.length, changedGuides: 31, changedProducts: 3, changedRoundups: 0, preservedDecisionCases: preservedDecisions.length, ...(runtimeChecks ? { runtimeChecks } : {}), edited }, null, 2));
