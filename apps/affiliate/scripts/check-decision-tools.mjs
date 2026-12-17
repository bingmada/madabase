import assert from "node:assert/strict";
import { loadAffiliateTypescript as load } from "./lib/load-affiliate-typescript.mjs";
const {
  initialWiring,
  ports,
  layouts,
  feeds,
  wiringHash,
  readWiring,
  checkWiring,
  pickPlug,
  plugs,
  decoPath,
  tapoPath,
  xfinityPath,
} = load("../../lib/decision-tools.ts");
const { findProduct, findGuide } = load("../../lib/content.ts");
const { validateShoppingEvent } = load("../../lib/shopping-events.ts");
const { allShoppingChoices } = load("../../lib/shopping-catalog.ts");
const { eventRelease, journeyHosts } = load(
  "../../../../shared/shopping-events.ts",
);
const choices = allShoppingChoices();
const base = {
  ...initialWiring,
  mode: "router",
  feed: "handoff",
  layout: "main",
  nodes: 2,
  clients: 1,
};
const plan = (patch = {}) => checkWiring({ ...base, ...patch });
const ap = { mode: "ap", feed: "bgw", layout: "upstream", lan: 1 };
assert.equal(plan().status, "keep");
assert.match(plan().budget[0], /0 free/);
assert.equal(plan({ clients: 2 }).short, true);
assert.equal(plan({ model: "BE25", layout: "downstream" }).status, "keep");
assert.equal(plan({ model: "BE67" }).short, true);
assert.equal(plan({ model: "BE85" }).short, false);
assert.equal(plan({ layout: "upstream", lan: 5 }).status, "adjust");
assert.equal(plan({ layout: "loop" }).status, "adjust");
assert.equal(plan({ feed: "xfi" }).status, "adjust");
assert.equal(plan({ feed: "bridge" }).status, "keep");
assert.equal(plan({ feed: "passthrough" }).status, "keep");
assert.equal(plan({ feed: "special" }).status, "unknown");
assert.equal(plan({ mode: "ap" }).status, "adjust");
assert.equal(plan({ ...ap, lan: 0 }).status, "unknown");
assert.equal(plan({ ...ap, capacity: 4 }).short, true);
assert.equal(plan(ap).status, "keep");
assert.match(plan(ap).budget[2], /5 required.*0 free/);
assert.equal(plan({ ...ap, layout: "gateway", lan: 3 }).short, true);
assert.equal(plan({ ...ap, layout: "gateway", lan: 4 }).status, "keep");
assert.equal(plan({ ...ap, layout: "main" }).status, "keep");
assert.equal(plan({ mode: "unknown" }).status, "unknown");
assert.equal(plan({ layout: "unknown" }).status, "unknown");
const { networkCatalog } = load("../../lib/network-catalog.ts");
const { networkPagePlans } = load("../../lib/network-journeys.ts");
const paths = new Set(networkCatalog().map((x) => x.path));
assert.equal(paths.size, 170);
assert.deepEqual(new Set(networkPagePlans.map((x) => x.path)), paths);
for (const { path, next } of networkPagePlans) {
  assert.equal(next.length, 2);
  for (const n of next) {
    assert.notEqual(n.href, path);
    assert.ok(
      paths.has(n.href) ||
        n.href.startsWith("/categories/") ||
        n.href.startsWith("/search") ||
        n.href.startsWith("https://homeoffice.madabase.com/"),
      n.href,
    );
  }
}
let cases = 0;
for (const mode of ["router", "ap", "unknown"])
  for (const model of Object.keys(ports))
    for (const layout of Object.keys(layouts))
      for (const feed of Object.keys(feeds))
        for (const nodes of [1, 3, 6])
          for (const clients of [0, 2, 16]) {
            const a = {
              ...base,
              mode,
              model,
              layout,
              feed,
              nodes,
              clients,
              lan: 3,
            };
            const b = readWiring(wiringHash(a));
            assert.ok(b);
            assert.equal(wiringHash(b), wiringHash(a));
            assert.deepEqual(checkWiring(b), checkWiring(a));
            if (checkWiring(a).status === "keep") {
              assert.ok(
                mode === "ap"
                  ? ["routing", "xfi", "bgw"].includes(feed)
                  : mode === "router" &&
                      ["handoff", "bridge", "passthrough"].includes(feed) &&
                      ["main", "downstream"].includes(layout),
              );
              assert.doesNotMatch(
                checkWiring(a).budget.join(" "),
                /short|unknown/,
              );
            }
            cases++;
          }
for (const h of [
  "",
  wiringHash(base) + ".extra",
  wiringHash(base) + "?utm_source=foo",
  wiringHash(base).replace("BE63", "__proto__"),
  wiringHash(base).replace(".2.", ".99."),
  wiringHash(base).replace("main", "constructor"),
])
  assert.equal(readWiring(h), undefined);
assert.equal(pickPlug("energy", true, 2).id, "P110M");
assert.match(pickPlug("control", true, 1).detail, /smaller/);
assert.equal(pickPlug("control", true, 3).id, "P125M");
assert.equal(pickPlug("control", false, 3).id, "verify");
assert.equal(pickPlug("platform", true, 3).id, "verify");
assert.equal(pickPlug("keep", false, 3).id, "keep");
const valid = (site, path, eventType, position, productSlug = "", extra = {}) =>
  validateShoppingEvent(
    {
      site,
      path,
      eventType,
      position,
      productSlug,
      merchant: "",
      releaseId: eventRelease(eventType, position),
      sessionId: "12345678-1234-4234-8234-123456789012",
      device: "mobile",
      channel: "direct",
      source: "direct",
      campaign: "",
      ...extra,
    },
    journeyHosts[site],
    choices,
  );
for (const [id, p] of Object.entries(plugs)) {
  const prod = findProduct("smarthome", p.slug);
  assert.equal(prod.specs.Model, id);
  assert.ok(prod.specs.Pack.startsWith(p.pack + "-pack"));
  assert.equal(
    new URL(prod.offers[0].url).pathname,
    "/dp/" + (id === "P110M" ? "B0DKG52WQ4" : "B0BXMNJDW3"),
  );
  assert.ok(
    valid(
      "smarthome",
      tapoPath,
      "shopping_model_open",
      "tapo-choice",
      "smarthome:" + p.slug,
    ),
  );
}
for (const [site, path, type, outcome] of [
  ["network", decoPath, "decision_view", "landing"],
  ["network", decoPath, "decision_complete", "keep"],
  ["smarthome", tapoPath, "decision_complete", "verify"],
  ["network", decoPath, "decision_save", "file"],
  ["network", xfinityPath, "decision_save", "copy"],
  ["network", "/compatibility/ethernet", "decision_complete", "conditional"],
  ["homeoffice", "/compatibility/docks", "decision_complete", "compared"],
]) {
  assert.ok(valid(site, path, type, outcome), path);
  assert.ok(!valid(site, path, type, "invented"));
  assert.ok(!valid(site, path, type, outcome, "", { answers: "private" }));
  assert.ok(
    !valid(site, path, type, outcome, "", { releaseId: "shopping-20261205" }),
  );
}
assert.ok(!valid("network", tapoPath, "decision_complete", "keep"));
assert.ok(
  !valid(
    "smarthome",
    tapoPath,
    "shopping_model_open",
    "tapo-choice",
    "smarthome:aqara-hub-m3",
  ),
);
assert.ok(!valid("network", decoPath, "decision_complete", "p110m"));
assert.match(
  findGuide("smarthome", tapoPath.slice(8)).quickAnswer,
  /Both US plugs support Matter/,
);
assert.match(
  findGuide("network", decoPath.slice(8)).quickAnswer,
  /access point/,
);
console.log({
  wiringCases: cases,
  modelChecks: "passed",
  scopeAndPrivacy: "passed",
});
