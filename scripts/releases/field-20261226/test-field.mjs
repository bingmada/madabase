import assert from "node:assert/strict";
import { loadAffiliateTypescript as load } from "../../../apps/affiliate/scripts/lib/load-affiliate-typescript.mjs";

const { calculate, problems } = load("../../../shared/field-math.ts");
const result = (key, ...values) => calculate(key, values.map(String));
for (const [key, spec] of Object.entries(problems)) {
  const example = spec.fields.map(field => String(field[1]));
  assert(calculate(key, example));
  assert.equal(calculate(key, example.slice(1)), null);
  spec.fields.forEach(([, , min, max, decimals = 0], i) => {
    for (const bad of ["", " ", "Infinity", "2e1", "NaN", -1, min - 1, max + 1, (1 / (10 ** (decimals + 1))).toFixed(decimals + 1)]) {
      const input = [...example];
      input[i] = String(bad);
      assert.equal(calculate(key, input), null);
    }
    for (const valid of [min, max]) {
      const input = [...example];
      input[i] = String(valid);
      assert(calculate(key, input));
    }
  });
}
assert.equal(result("network", 0, 0, 0).value, "1 port");
assert.match(result("network", 2, 3, 1).note, /1 cable unplugged/);
assert.equal(result("network", 1, 2, 1).value, "5 ports");
assert.match(result("network", 2, 6, 1).note, /at least 10/);
assert.equal(result("smarthome", 95, 5, 180, 36).value, "$95.00");
assert.equal(result("smarthome", 0.1, 0.1, 0.3, 2).value, "Even");
assert.match(result("smarthome", 95, 5, 180, 36).note, /month 17/);
assert.equal(result("smarthome", 50, 0, 55, 2).label, "Plan setup costs less");
assert.equal(result("homeoffice", 24, 24, 3).value, "51 in");
assert.match(result("homeoffice", 23.1, 24.9, 0).note, /0 in to spare/);
assert.equal(result("baby", 32, 18, 25, 19, 11, 26).label, "Depth shortfall");
assert.match(result("baby", 32, 18, 26, 19, 11, 26).note, /flush fit/);
assert.equal(result("pet", 19, 23, 18).value, "5 g");
assert.match(result("pet", 0, 20, 25).note, /missed drop/);
console.log("All five calculators passed their example, boundary and invalid-input checks.");
