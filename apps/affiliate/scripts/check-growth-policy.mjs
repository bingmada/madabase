import assert from "node:assert/strict";
import fs from "node:fs";
import { assertSearchRecoveryPublishingAllowed } from "./search-recovery-freeze.mjs";
import { amazonFamilyTitleMeetsPolicy } from "./amazon-family-semantic-policy.mjs";

const read = name => JSON.parse(fs.readFileSync(new URL(`../config/${name}`, import.meta.url), "utf8"));
const current = read("current-growth-policy.json");
const legacy = read("portfolio-recovery-2026-10-08.json");
assert.equal(read("search-recovery-control.json").freeze.active, false);
assert.notEqual(legacy.publicationFreeze.status, "active");
assert.equal(current.siteRetirement.authorized, false);
assert.equal(new Set(current.protectedBaseCanonicals.map(row => row.url)).size, current.protectedBaseCanonicals.length);
for (const page of legacy.protectedBaseCanonicals) assert.ok(current.protectedBaseCanonicals.some(row => row.url === page.url), `Lost protected asset: ${page.url}`);
assert.doesNotThrow(() => assertSearchRecoveryPublishingAllowed({ sites: ["network"], action: "query-backed-existing-page-refresh" }));
assert.doesNotThrow(() => assertSearchRecoveryPublishingAllowed({ sites: ["network"], action: "scoped-product-authoring" }));
assert.throws(() => assertSearchRecoveryPublishingAllowed({ sites: current.activeSites, action: "bulk-family-product-publication" }), /explicitly approved batch/);
assert.throws(() => assertSearchRecoveryPublishingAllowed({ sites: ["network"], action: "bulk-family-product-publication", batchId: "unapproved" }), /explicitly approved batch/);
const verifiedFamilies = ["table-booster-seats", "five-g-home-internet-gateways", "sfp-plus-network-switches", "wireless-pump-pet-fountains"];
for (const listing of read("amazon-family-products.json").products.filter(item => verifiedFamilies.includes(item.familySlug))) {
  assert.equal(amazonFamilyTitleMeetsPolicy(listing.familySlug, listing.title), true, listing.familySlug);
}
for (const [family, accessory] of [
  ["table-booster-seats", "Ingenuity Deluxe Comfort 16983 cushion pad only"],
  ["five-g-home-internet-gateways", "GL-XE3000 Puli AX antenna kit"],
  ["sfp-plus-network-switches", "NICGIGA S25-0802 SFP+ transceiver module pack"],
  ["wireless-pump-pet-fountains", "PETKIT Eversweet 3 Pro P4108 replacement wireless pump only"],
]) assert.equal(amazonFamilyTitleMeetsPolicy(family, accessory), false, accessory);
console.log(JSON.stringify({ passed: true, legacyInventoryFreeze: "superseded", protectedBaseCanonicals: current.protectedBaseCanonicals.length, scopedAuthoringAllowed: true, unapprovedBulkPublicationBlocked: true, retirementAuthorized: false }));
