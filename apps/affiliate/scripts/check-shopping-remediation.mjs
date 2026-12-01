import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadAffiliateTypescript } from "./lib/load-affiliate-typescript.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const load = file => loadAffiliateTypescript(path.join(root, file));
const { siteProducts } = load("apps/affiliate/lib/content.ts");
const { shoppingChoicesForSite, allShoppingChoices } = load("apps/affiliate/lib/shopping-catalog.ts");
const { filterShoppingChoices } = load("apps/shared/shopping.ts");
const { allSiteSearchIndex } = load("apps/affiliate/lib/site-search.ts");
const { searchContent } = load("apps/shared/content-search.ts");
const { conciseReaderCopy } = load("apps/affiliate/lib/reader-copy.ts");
const sites = ["homeoffice", "network", "smarthome", "baby", "pet"];
const products = sites.flatMap(siteProducts);
const choices = allShoppingChoices();
const baseline = JSON.parse(fs.readFileSync(path.join(root, "apps/affiliate/reports/full-content-screen-2026-12-01/source-inventory.json"), "utf8"));
const checks = [];
function check(name, run) { run(); checks.push(name); }
check("Published catalog keeps its original discovery boundary and product identities", () => {
  assert.equal(products.length, 126);
  assert.equal(choices.length, 121);
  assert.equal(new Set(choices.map(c => c.id)).size, choices.length);
  for (const product of products) {
    const old = baseline.pages.find(p => p.site === product.site && p.kind === "reviews" && p.slug === product.slug)?.content;
    assert(old, `No audited identity: ${product.site}:${product.slug}`);
    assert.equal(product.asin, old.asin);
    assert.equal(product.specs.ASIN, old.specs.ASIN);
    assert.equal(product.discoveryExcluded, old.discoveryExcluded);
    assert.equal(product.sitemapExcluded, old.sitemapExcluded);
    if (!old.offers.length) assert.equal(product.offers.length, 0, `Original hold restored: ${product.slug}`);
    const visible = product.publicationStatus !== "draft" && !product.discoveryExcluded && !product.sitemapExcluded;
    assert.equal(choices.some(c => c.id === `${product.site}:${product.slug}`), visible);
  }
});
check("Requirement matches retain their exact model field and all qualifications", () => {
  for (const choice of choices) {
    const product = products.find(p => `${p.site}:${p.slug}` === choice.id);
    for (const requirement of choice.requirements) assert.equal(requirement.value, product.specs[requirement.field]);
  }
  const baby = shoppingChoicesForSite("baby");
  const eight = filterShoppingChoices(baby, { task: "bottle-washer", requirement: "eight-bottle-layout" });
  assert.deepEqual(eight.map(c => c.id), ["baby:momcozy-deepclean-d8-bottle-washer"]);
  assert.match(eight[0].requirements.find(r => r.id === "eight-bottle-layout").value, /specified layout/);
  assert(!filterShoppingChoices(baby, { requirement: "outward-carry" }).some(c => /purehug|tula-lite/.test(c.id)));
  assert(!filterShoppingChoices(choices, { requirement: "energy-monitoring" }).some(c => /p125m/.test(c.id)));
});
check("Model cards cannot turn context artwork or paused references into live product offers", () => {
  for (const choice of choices) {
    assert(!choice.image || choice.image.alt !== "Editorial context image; not a photograph of the named product");
    const product = products.find(p => `${p.site}:${p.slug}` === choice.id);
    assert.equal(choice.retailerLinkProvided, product.offers.length > 0);
  }
  assert.equal(choices.find(c => c.id.endsWith("flexispot-e7-mini-standing-desk")).retailerLinkProvided, false);
});
check("Exact-model search finds D8 on the main index and rejects unknown model lookalikes", () => {
  const index = allSiteSearchIndex();
  const d8 = searchContent(index, "Momcozy D8");
  assert(d8.some(c => c.href.endsWith("/reviews/momcozy-deepclean-d8-bottle-washer")));
  assert(d8.some(c => c.href.endsWith("/best/momcozy-deepclean-d8-vs-kleanpal-pro")));
  assert.equal(searchContent(index, "TS9999 dual monitors").length, 0);
  assert.equal(searchContent(index, "bottle washers", { site: "pet" }).length, 0);
  const main = JSON.parse(fs.readFileSync(path.join(root, "apps/main/lib/search-index.json"), "utf8"));
  assert(main.some(c => c.href.endsWith("/reviews/momcozy-deepclean-d8-bottle-washer")));
});
check("Display normalization preserves negation, uncertainty, fit conditions and ordinary prose", () => {
  const clauses = [
    "This is not a hands-on test or a live retailer check.",
    "The supplied manual does not establish a different regional model or local 230 V approval.",
    "No physical measurements or live availability are inferred from this record.",
    "A monitor arm can make a small desk look more expensive than it is.",
    "The dimensions apply only if the received revision matches; do not borrow Pro specifications.",
  ];
  for (const clause of clauses) assert.equal(conciseReaderCopy(clause, true), clause);
});
check("Diaper disposal and the cross-site wired journey retain the correct destination", () => {
  assert.equal(products.find(p => p.slug === "ubbi-steel-diaper-pail").category, "gear");
  const main = fs.readFileSync(path.join(root, "apps/main/lib/content.ts"), "utf8");
  assert(!main.includes("/guides/ethernet-adapter-speed-troubleshooting"));
  assert(main.includes("https://network.madabase.com/guides/usb-c-ethernet-adapter-guide"));
});
const result = { passed: true, checks, products: products.length, discoverableModels: choices.length, requirementOptions: new Set(choices.flatMap(c => c.requirements.map(r => r.id))).size, modelsWithRequirementFields: choices.filter(c => c.requirements.length).length, scope: "Current runtime catalog, original publication boundaries, identity/hold preservation, search outcomes and display semantics. No fresh retail observation, whole-site factual certification or deployment." };
console.log(JSON.stringify(result, null, 2));
