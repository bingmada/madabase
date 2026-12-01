import assert from "node:assert/strict";
import { loadAffiliateTypescript } from "./lib/load-affiliate-typescript.mjs";

const content = loadAffiliateTypescript("../../lib/content.ts");
const repairs = loadAffiliateTypescript("../../lib/audit-baby-pet-repairs.ts");
const { repairBabyPetProduct: product, repairBabyPetGuide: guide, repairBabyPetRoundup: roundup } = repairs;

function frozen(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  for (const child of Object.values(value)) frozen(child);
  return Object.freeze(value);
}
const checks = [];
const check = (name, run) => { run(); checks.push(name); };
const getProduct = (slug) => structuredClone(content.findProduct("baby", slug));
const getGuide = (site, slug) => structuredClone(content.findGuide(site, slug));

check("non-target objects retain identity, including same slug on another site", () => {
  const p = frozen(getProduct("infant-optics-dxr-8-pro"));
  assert.equal(product(p), p);
  const g = frozen(getGuide("pet", "automatic-feeder-cleaning-checklist"));
  assert.equal(guide(g), g);
  const r = frozen(structuredClone(content.siteRoundups("pet")[0]));
  assert.equal(roundup(r), r);
  const otherSite = frozen({ ...getProduct("ubbi-steel-diaper-pail"), site: "pet", category: "feeding" });
  assert.equal(product(otherSite), otherSite);
});

check("diaper disposal and wipe care are discoverable under Daily Gear without new URLs", () => {
  const p = frozen(getProduct("ubbi-steel-diaper-pail"));
  assert.equal(product(p).category, "gear");
  assert.equal(product(p).slug, p.slug);
  for (const slug of ["diaper-pail-replacement-bag-annual-cost-guide", "baby-wipe-warmers-buying-guide"]) {
    const before = frozen(getGuide("baby", slug));
    const after = guide(before);
    assert.equal(after.category, "gear");
    assert.equal(after.slug, before.slug);
    assert.deepEqual(after.relatedProducts, before.relatedProducts);
    assert.deepEqual(after.sources, before.sources);
  }
});

check("the latest recorded booster observation replaces the old current-state contradiction", () => {
  const family = content.siteGuides("baby").filter((g) => g.familySlug === "table-booster-seats");
  assert.equal(family.length, 6);
  for (const value of family) {
    const before = frozen(structuredClone(value));
    const after = guide(before);
    const dated = after.sections.find((s) => s.heading === "Dated US offer record — November 1, 2026");
    assert.ok(dated, before.slug);
    assert.match(dated.body, /On November 1, 2026/);
    assert.match(dated.body, /not a current stock or return guarantee/);
    assert.match(dated.body, /B01M8QX6OE identity remains blocked/);
    assert.ok(!JSON.stringify(after.sections).includes("currently has only a third-party offer"));
    assert.ok(!JSON.stringify(after.sections).includes("the prior Amazon.com offer is historical"));
    assert.deepEqual(after.sources, before.sources);
    assert.deepEqual(after.decisionPurchase, before.decisionPurchase);
    assert.equal(after.slug, before.slug);
  }
});

check("unrelated future booster text is not overwritten by the dated repair", () => {
  const before = frozen({ ...getGuide("baby", "table-booster-seats-buying-guide"), sections: [{ heading: "New evidence", body: "A future independently checked statement." }] });
  assert.equal(guide(before), before);
});

check("powered wet-food ownership metadata matches its body without altering food limits", () => {
  const before = frozen(getGuide("pet", "wet-food-automatic-feeders-ownership-cost-and-maintenance"));
  const after = guide(before);
  assert.match(after.title, /Powered Cooling/);
  assert.ok(!/freezer preparation|ice packs|batteries/i.test(after.dek + after.title));
  assert.deepEqual(after.sections, before.sections);
  assert.deepEqual(after.sources, before.sources);
  assert.deepEqual(after.decisionPurchase, before.decisionPurchase);
  assert.equal(after.slug, before.slug);
});

check("publisher-source repairs preserve model/merchant identity and add no purchase destination", () => {
  const cases = [
    ["pet-carrier-backpacks-buying-guide", "https://catvets.com/resource/aafp-isfm-cat-friendly-veterinary-interaction-guidelines/"],
    ["dog-exercise-pens-buying-guide", "https://www.akc.org/expert-advice/training/how-to-crate-train-dog/"],
    ["airline-dog-crates-buying-guide", "https://www.iata.org/en/youandiata/travelers/traveling-with-pets/"],
  ];
  for (const [slug, url] of cases) {
    const before = frozen(getGuide("pet", slug));
    const after = guide(before);
    assert.ok(after.sources.some((s) => s.url === url));
    assert.deepEqual(after.sections, before.sections);
    assert.deepEqual(after.relatedProducts, before.relatedProducts);
    assert.deepEqual(after.decisionPurchase, before.decisionPurchase);
  }
});

check("Brezza source drift stays unresolved instead of borrowing another model's manual", () => {
  const before = frozen(getProduct("baby-brezza-smart-bottle-warmer"));
  const after = product(before);
  const directory = after.sources.filter((s) => s.url === "https://babybrezza.com/pages/user-manuals-united-states/1000");
  assert.equal(directory.length, 1);
  assert.match(directory[0].note, /not proof of BRZ0088 applicability/);
  assert.ok(after.sources.some((s) => /historical product reference/.test(s.name)));
  assert.ok(!after.sources.some((s) => s.note?.includes("Current official Bluetooth")));
  assert.deepEqual(after.offers, before.offers);
  assert.deepEqual(after.specs, before.specs);
  const original = frozen(structuredClone(content.findRoundup("baby", "philips-avent-scf358-vs-baby-brezza-smart-bottle-warmer")));
  const comparison = roundup(original);
  assert.match(comparison.sections.find((s) => s.heading === "Choose the simpler control loop").body, /has not been mapped/);
  assert.deepEqual(comparison.productSlugs, original.productSlugs);
  assert.deepEqual(comparison.comparisonTable, original.comparisonTable);
});

check("all eight original Baby purchase holds remain held with unchanged exact identities", () => {
  const slugs = ["babybjorn-carrier-harmony", "babybjorn-carrier-mini-3d-mesh", "momcozy-purehug-baby-carrier", "ergobaby-omni-breeze-carrier", "bc-babycare-hexa-effortless-carrier", "bc-babycare-3-in-1-potty-chair", "nanit-pro-smart-baby-monitor", "summer-3dlite-convenience-stroller"];
  for (const slug of slugs) {
    const before = frozen(getProduct(slug));
    const after = product(before);
    assert.equal(after.offers.length, 0, slug);
    for (const key of ["asin", "offers", "specs", "purchaseAlternatives", "amazonDetailUrl", "publicationStatus", "sitemapExcluded"])
      assert.deepEqual(after[key], before[key], `${slug}: ${key}`);
  }
});

check("every current runtime object is immutable and repeated repair is stable", () => {
  for (const site of ["network", "smarthome", "homeoffice", "baby", "pet"]) {
    for (const [items, repair] of [[content.siteProducts(site), product], [content.siteGuides(site), guide], [content.siteRoundups(site), roundup]]) {
      for (const item of items) {
        const before = frozen(structuredClone(item));
        const serialized = JSON.stringify(before);
        const once = repair(before);
        assert.equal(JSON.stringify(before), serialized);
        assert.deepEqual(repair(frozen(once)), once, `${site}:${item.slug}`);
      }
    }
  }
});

console.log(JSON.stringify({ ok: true, checks: checks.length, scenarios: checks, meaning: "Focused content/identity regression checks. No merchant verification or publication was performed." }, null, 2));
