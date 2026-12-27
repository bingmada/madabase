import assert from "node:assert/strict";
import fs from "node:fs";
import { loadAffiliateTypescript as load } from "../../apps/affiliate/scripts/lib/load-affiliate-typescript.mjs";

assert.notEqual(process.env.AFFILIATE_INCLUDE_DRAFTS, "1", "Use the published guide inventory");
const { siteGuides } = load("../../lib/content.ts");
const { amazonFamilyProductInventory } = load("../../lib/amazon-family-products.ts");
const root = new URL(".", import.meta.url);
const target = new URL("../../apps/shared/setups/active.json", root);
const { amazonAsinAffiliateUrl, isCurrentAmazonListingUrl } = load("../../lib/affiliate-tracking.ts");
const listings = JSON.parse(fs.readFileSync(new URL("amazon-us.json", root)));
const receipts = JSON.parse(fs.readFileSync(new URL("../../docs/scenario-program/manufacturer-checks.json", root)));
const { blocks } = JSON.parse(fs.readFileSync(new URL("../../apps/affiliate/config/amazon-offer-blocks.json", root)));
const denied = new Set(blocks.map(b => b.asin));
const waves = 10;
const sites = ["network", "smarthome", "homeoffice", "pet", "baby"];
const makers = new Map(Object.entries({
  "www.truecable.com": "trueCABLE", "www.keychron.com": "Keychron", "www.westpaw.com": "West Paw",
  "www.petkit.com": "PETKIT", "www.wyze.com": "Wyze", "www.bumkins.com": "Bumkins",
  "shop.meross.com": "Meross", "catdancer.com": "Cat Dancer",
  "store.ui.com": "Ubiquiti", "plugable.com": "Plugable", "www.twelvesouth.com": "Twelve South",
  "us.aqara.com": "Aqara", "us.switch-bot.com": "SwitchBot", "ruffwear.com": "Ruffwear",
  "petlibro.com": "PETLIBRO", "mushie.com": "Mushie", "babybrezza.com": "Baby Brezza",
  "frida.com": "Frida", "hellomockingbird.com": "Mockingbird", "ezpzfun.com": "ezpz"
}));
const families = amazonFamilyProductInventory();
const categoryOf = g => g.category === "feeding-hydration-routines" ? "feeding" : g.category;
const directory = [], drafts = [], urls = new Set(), ids = new Set();
for (const site of sites) {
  const guides = siteGuides(site).filter(g => !g.sitemapExcluded && !g.discoveryExcluded);
  const rows = JSON.parse(fs.readFileSync(new URL(site + ".json", root)));
  const link = g => "/guides/" + g.slug;
  for (const family of families.filter(f => f.site === site)) {
    const group = guides.filter(g => g.familySlug === family.familySlug);
    const guide = group.find(g => g.familyRole === "buying") || group[0];
    assert(guide, site + "/" + family.familySlug);
    // A published guide can use a replacement offer. Never import the historical ASIN or buy link.
    directory.push({ site, title: family.familyName, guide: link(guide), category: categoryOf(guide) });
  }
  for (let batch = 1; batch <= waves; batch++) {
    assert.equal(rows.filter(x => x.batch === batch).length, 2, site + " wave " + batch);
  }
  assert.equal(rows.length, waves * 2);
  for (const row of rows) {
    const { id, batch, title, check, skip, options, related, source } = row;
    const guide = guides.find(g => g.slug === row.guide);
    assert(guide && /^[a-z][a-z0-9-]+$/.test(id) && !ids.has(id), site + "/" + id);
    ids.add(id);
    assert(title.trim() && check.length > 60 && skip.length > 45 && options.length === 2, id);
    assert.notEqual(options[0].condition, options[1].condition);
    if (source) assert(/^https:\/\/www\.(cdc|cpsc)\.gov\/[\w./-]+$/.test(source), id);
    if (site === "baby" && batch < 6) assert(source, id);
    for (const o of options) {
      const proof = listings[o.asin];
      assert(/^B0[A-Z0-9]{8}$/.test(o.asin) && !denied.has(o.asin), o.name);
      assert(proof?.site === site && proof.project === id && proof.model === o.name && proof.checked === o.verified, o.name);
      assert(proof.references.length && proof.references.every(r => new URL(r).protocol === "https:"), o.name);
      assert(o.name.trim() && o.detail.length > 50 && o.condition.trim(), id);
      assert.equal(new Date(o.verified).toISOString().slice(0, 10), o.verified);
      if (o.url) {
        // Manufacturer pages identify hardware. Stock at a different retailer is independent.
        const u = new URL(o.url);
        const r = receipts[o.url];
        assert(makers.has(u.host) && r?.canonical === o.url && r.name === o.identity &&
          r.status === "200" && new URL(r.final).host === u.host, o.name);
        o.maker = makers.get(u.host);
      } else assert(o.maker?.trim(), o.name);
      o.url = amazonAsinAffiliateUrl(site, o.asin);
      assert(isCurrentAmazonListingUrl(o.url, "us", site) && new URL(o.url).pathname === "/dp/" + o.asin, o.name);
      assert(!urls.has(o.asin), "Duplicated ASIN " + o.asin);
      urls.add(o.asin);
    }
    if (row.route) assert(row.route.length >= 3 && row.route.every(x => x.trim()), id);
    if (row.safety) assert.equal(new URL(row.safety).origin, "https://www.cpsc.gov");
    drafts.push({ site, id, batch, title, check, skip, options, related, source,
      route: row.route, question: row.question, safety: row.safety,
      guide: link(guide), guideTitle: guide.title, category: categoryOf(guide) });
  }
}
for (const d of drafts) if (d.related) assert(d.related !== d.id && ids.has(d.related), d.related);
assert.equal(Object.keys(listings).length, urls.size);
assert.equal(urls.size, sites.length * waves * 4);
assert.equal(new Set(directory.map(x => x.site + x.guide)).size, directory.length);
function compile(through) {
  const visible = drafts.filter(d => d.batch <= through);
  const cases = visible.map(({ batch, related, options, ...d }) => {
    const other = visible.find(row => row.id === related);
    return { ...d, options: options.map(({ name, condition, detail, url, verified, maker, asin }) =>
      ({ name, condition, detail, url, verified, maker, asin })),
      ...(other ? { next: { id: other.id, site: other.site, title: other.title } } : {}) };
  });
  return { through, cases, directory: through ? directory : [] };
}
const serialize = x => JSON.stringify(x) + "\n";
const args = process.argv.slice(2);
if (!args.length || args.join(" ") === "--audit") {
  for (let n = 0; n <= waves; n++) {
    const out = compile(n);
    const data = serialize(out);
    assert.equal(out.cases.length, n * 10);
    const { matchSetup, matchModel } = load("../../../shared/setups/model.ts");
    for (const d of out.cases) for (const o of d.options) {
      assert(matchSetup(d, o.name) && matchModel({ ...d, ...o }, o.name), o.name);
    }
    assert.equal(out.directory.length, n ? families.length : 0);
    for (const d of drafts) for (const o of d.options) assert.equal(data.includes('"' + o.url + '"'), d.batch <= n);
    for (const d of out.cases) if (d.next) assert(out.cases.some(r => r.id === d.next.id));
  }
  const current = fs.readFileSync(target, "utf8");
  const { through, preview } = JSON.parse(current);
  assert(Number.isInteger(through) && through >= 0 && through <= waves);
  assert.equal(serialize({ ...compile(through), ...(preview ? { preview: true } : {}) }) === current, true, "Regenerate active.json for the selected wave");
  console.log("PASS 0..10 • %d topics • %d setups • %d destinations • active %d", directory.length, ids.size, urls.size, through);
} else {
  assert(args[0] === "--through" && /^(?:[0-9]|10)$/.test(args[1]) &&
    (args.length === 2 || (args.length === 3 && args[2] === "--preview")), "Use --through 0..10 [--preview]");
  const n = Number(args[1]);
  if (n && !args.includes("--preview")) {
    assert.equal(n, waves, "All five sites must ship together. Use --preview for partial development.");
    const checks = JSON.parse(fs.readFileSync(new URL("detail-review.json", root)));
    const reviewed = new Map(checks.map(r => [r.asin, r]));
    assert(checks.length === urls.size && reviewed.size === urls.size, "Missing or repeated product checks");
    for (const [asin, entry] of Object.entries(listings)) {
      const check = reviewed.get(asin);
      assert(check?.matched === true && check.availabilityNotice === false &&
        check.site === entry.site && check.model === entry.model && check.checkedOn === entry.checked,
        "Recheck US product, option and availability for " + asin);
      const age = Date.now() - Date.parse(entry.checked + "T00:00:00Z");
      assert(age >= -86400000 && age <= 7 * 86400000, "Refresh listing review for " + entry.model);
    }
  }
  const temporary = new URL("active.json." + process.pid + ".tmp", target);
  fs.writeFileSync(temporary, serialize({ ...compile(n), ...(n && args[2] ? { preview: true } : {}) }));
  fs.renameSync(temporary, target);
  console.log("Local selection only • through %d • %d setups%s", n, n * 10, args[2] ? " • PREVIEW without live checks" : "");
}
