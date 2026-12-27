"use client";

import { useState } from "react";
import type { Setup } from "./model";

type Field = [label: string, initial: number, max: number, decimal?: boolean];
type Estimate = { label: string; fields: Field[]; result: (numbers: number[]) => string };

const estimates: Record<string, Estimate> = {
  "power-cameras": {
    label: "Count powered ports",
    fields: [["Cameras", 4, 64], ["Access points", 1, 64], ["Other powered devices", 0, 64]],
    result: ([c, a, d]) => {
      const n = c + a + d;
      return n + " powered " + (n === 1 ? "port" : "ports") +
        " plus one uplink. " + (n > 8 ? "Both switches here fall short." :
          n > 4 ? "The Lite 8 has only four powered ports." : "Both have enough powered ports.") +
        " Allow for the power budget separately.";
    },
  },
  "laptop-nas": {
    label: "Time for one file",
    fields: [["Size in GB", 100, 100000, true], ["Slowest link in Gbps", 1, 100, true]],
    result: ([size, speed]) => "At least " + Math.ceil(size * 8 / speed) +
      " seconds at line rate. Storage, USB and network overhead add time.",
  },
  "recorder-sizing": {
    label: "Continuous recording",
    fields: [["Cameras", 4, 256], ["Mbps per camera", 4, 500, true], ["Days", 7, 365]],
    result: ([cams, rate, days]) => {
      const gb = cams * rate * 10.8 * days;
      return "About " + (gb >= 1000 ? (gb / 1000).toFixed(2) + " TB" : Math.ceil(gb) + " GB") +
        " of footage. Allow extra capacity for overhead and drive protection.";
    },
  },
  "nas-drive-bays": {
    label: "Photo library growth",
    fields: [["Current library in GB", 2000, 100000], ["GB per year", 400, 100000], ["Years", 3, 30]],
    result: ([now, yearly, years]) => (now + years * yearly).toLocaleString("en-US") +
      " GB for originals alone. Keep a separate backup.",
  },
  "desk-hub": {
    label: "USB socket tally",
    fields: [["Always connected", 6, 32], ["Occasional devices", 2, 32]],
    result: ([a, b]) => (a + b) + " downstream ports if everything needs data at once. Leave charging-only sockets out of the count.",
  },
  "food-batches": {
    label: "Divide a batch",
    fields: [["Prepared volume in ml", 360, 10000], ["Volume per compartment in ml", 60, 2000]],
    result: ([volume, portion]) => Math.floor(volume / portion) + " full compartments" +
      (volume % portion ? " plus " + volume % portion + " ml left over." : " with nothing left over.") +
      " Use the container’s fill line. This measures storage capacity only.",
  },
  "cabinet-light": {
    label: "Length of the lit sections",
    fields: [["First run in inches", 72, 1200, true], ["Second run in inches", 48, 1200, true]],
    result: ([a, b]) => ((a + b) / 12).toFixed(2) + " ft of light before cuts. Look up the strip’s cut intervals and allowed bends.",
  },
};
function Calculator({ spec, allowZero }: { spec: Estimate; allowZero: boolean }) {
  const [inputs, set] = useState(() => spec.fields.map(f => String(f[1])));
  const valid = spec.fields.every(([, , max, decimal], i) => {
    const n = Number(inputs[i]);
    return /^\d+(?:\.\d{1,2})?$/.test(inputs[i]) && n >= (allowZero ? 0 : decimal ? 0.01 : 1) &&
      n <= max && (decimal || Number.isInteger(n));
  });
  return <fieldset className="su-calc">
    <legend>{spec.label}</legend>
    <div>{spec.fields.map(([label, , max, decimal], i) =>
      <label key={label}>{label}<input type="number" inputMode={decimal ? "decimal" : "numeric"}
        step={decimal ? 0.01 : 1} min={allowZero ? 0 : decimal ? 0.01 : 1} max={max}
        value={inputs[i]} onChange={e => set(inputs.map((v, k) => i === k ? e.target.value : v))} /></label>)}</div>
    <output aria-live="polite">{valid ? spec.result(inputs.map(Number)) : "Use a number within the allowed range for each field."}</output>
  </fieldset>;
}

export function ProjectTools({ item }: { item: Setup }) {
  const spec = estimates[item.id];
  if (spec) return <Calculator spec={spec} allowZero={["power-cameras", "desk-hub", "cabinet-light"].includes(item.id)} />;
  if (!item.route) return null;
  return <ol className="su-route" aria-label="Connection order">
    {item.route.map((part, i) => <li key={part}>{i > 0 && <span aria-hidden="true">→</span>}{part}</li>)}
  </ol>;
}
