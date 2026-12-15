import assert from "node:assert/strict";
import { loadAffiliateTypescript } from "./lib/load-affiliate-typescript.mjs";

const { xfinitySetupPlan } = loadAffiliateTypescript("../../lib/xfinity-setup.ts");
const { aqaraFeatureChecks } = loadAffiliateTypescript("../../lib/aqara-feature-checks.ts");
const input = { goal: "own-router", router: "yes", features: "not-needed", apMode: "unknown", service: "unknown" };
const cases = [
  [{ ...input, goal: "" }, "choose-goal"],
  [{ ...input, goal: "keep", features: "activated-extenders" }, "keep-gateway"],
  [{ ...input, goal: "coverage" }, "coverage-first"],
  [{ ...input, router: "no" }, "check-router"],
  [{ ...input, router: "unknown" }, "check-router"],
  [{ ...input, router: "unexpected" }, "check-router"],
  [{ ...input, features: "unknown" }, "check-features"],
  [{ ...input, features: "unexpected" }, "check-features"],
  [{ ...input, features: "activated-extenders", apMode: "yes" }, "extender-conflict"],
  [{ ...input, features: "keep", apMode: "unknown" }, "check-ap-mode"],
  [{ ...input, features: "keep", apMode: "no" }, "check-ap-mode"],
  [{ ...input, features: "keep", apMode: "yes" }, "access-point"],
  [input, "bridge-plan"],
  [{ ...input, goal: "replace" }, "check-service"],
  [{ ...input, goal: "replace", service: "unexpected" }, "check-service"],
  [{ ...input, goal: "replace", service: "checked" }, "replacement-plan"],
];
for (const [answers, expected] of cases) assert.equal(xfinitySetupPlan(answers).id, expected, JSON.stringify(answers));
assert.match(xfinitySetupPlan(input).steps.join(" "), /Only one device/);
assert.match(xfinitySetupPlan(input).steps.join(" "), /Hotspot is not disabled/);
assert.match(xfinitySetupPlan({ ...input, features: "activated-extenders" }).summary, /cannot be enabled/);
assert.match(xfinitySetupPlan({ ...input, goal: "replace", service: "checked" }).summary, /does not.*approve a modem/);
assert.match(xfinitySetupPlan({ ...input, goal: "keep" }).summary, /No equipment purchase/);
assert.equal(new Set(aqaraFeatureChecks.map(row => row.id)).size, aqaraFeatureChecks.length);
const temperature = aqaraFeatureChecks.find(row => row.id === "temperature-t1");
assert.match(temperature.identity, /TH-S02D/);
assert.match(temperature.notAssumed, /Pressure.*unverified/);
assert.match(aqaraFeatureChecks.find(row => row.id === "door-t1").identity, /DW-S03D/);
assert.match(aqaraFeatureChecks.find(row => row.id === "presence-fp2").path, /HomeKit Device/);
// This exact document is linked from Aqara's official FP300 support page.
// Do not admit arbitrary Shopify storefronts or CDN files as manufacturer sources.
const officialExternalDocuments = new Set([
  "https://cdn.shopify.com/s/files/1/0710/9220/7830/files/Presence_Multi-Sensor_FP300_User_Manual-EN.pdf?v=1762828282",
]);
for (const row of aqaraFeatureChecks) {
  assert.ok(row.path && row.verify && row.notAssumed && row.sources.length);
  for (const source of row.sources) {
    const url = new URL(source.href);
    assert.equal(url.protocol, "https:");
    assert.ok(url.hostname === "aqara.com" || url.hostname.endsWith(".aqara.com") || url.hostname === "www.home-assistant.io" || officialExternalDocuments.has(url.href), `Unapproved manufacturer source: ${url.href}`);
  }
}
console.log(JSON.stringify({ passed: true, xfinityDecisions: cases.length, aqaraDocumentedPaths: aqaraFeatureChecks.length }));
