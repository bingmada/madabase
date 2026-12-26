import type { Room } from "./studio-rooms";

type Field = [
  label: string,
  example: number,
  min: number,
  max: number,
  decimals?: number,
];
type Problem = {
  title: string;
  hint: string;
  fields: Field[];
  paths: [[string, string], [string, string]];
};
export const problems: Record<Room, Problem> = {
  network: {
    title: "Will a five-port switch be enough?",
    hint: "Count only cables that end at this switch. One socket goes back to the router. Leave devices on the router out of this count.",
    fields: [
      ["Wired mesh nodes", 2, 0, 40],
      ["Other wired devices", 3, 0, 60],
      ["Spare ports wanted", 1, 0, 20],
    ],
    paths: [
      ["Map the Ethernet path", "compatibility/ethernet"],
      [
        "Check uplink and NAS ports",
        "guides/2-5gbe-switch-port-budget-for-nas-mesh",
      ],
    ],
  },
  smarthome: {
    title: "What will doorbell history cost?",
    hint: "Compare one camera with a monthly recording plan against a second setup with no recurring fee. Include required hubs, storage and installation in the two starting prices.",
    fields: [
      ["Plan model · upfront $", 95, 0, 99999, 2],
      ["Recording · $ / month", 5, 0, 999, 2],
      ["Local setup · upfront $", 180, 0, 99999, 2],
      ["Months to compare", 36, 1, 180],
    ],
    paths: [
      [
        "Check recording and storage",
        "guides/video-doorbell-battery-storage-subscription-guide",
      ],
      [
        "Compare Ring and Tapo",
        "best/ring-battery-doorbell-plus-2nd-gen-vs-tapo-d210",
      ],
    ],
  },
  homeoffice: {
    title: "Will both screens fit on a 48-inch desk?",
    hint: "Measure the outside of each screen across the bezel, not the advertised diagonal. For one screen, set the second to zero. Add space for a gap, speakers and any side clearance.",
    fields: [
      ["First screen · in", 24, 0.1, 150, 1],
      ["Second screen · in", 24, 0, 150, 1],
      ["Extra space · in", 3, 0, 100, 1],
    ],
    paths: [
      ["Compare 48 and 55 inches", "guides/48-vs-55-inch-desk-guide"],
      ["Check arm and desk fit", "compatibility/monitor-arms"],
    ],
  },
  baby: {
    title: "Will the folded stroller clear the trunk?",
    hint: "Choose one loading direction. Measure the narrowest clear rectangle from the opening to the cargo bay. Include wheels and the handle in your folded measurements. Use inches throughout.",
    fields: [
      ["Clear width · in", 32, 0.1, 200, 1],
      ["Clear height · in", 18, 0.1, 200, 1],
      ["Usable depth · in", 25, 0.1, 200, 1],
      ["Folded width · in", 19, 0.1, 200, 1],
      ["Folded height · in", 11, 0.1, 200, 1],
      ["Folded depth · in", 26, 0.1, 200, 1],
    ],
    paths: [
      [
        "Try another loading angle",
        "guides/travel-stroller-folded-size-checklist",
      ],
      ["Compare travel strollers", "best/best-travel-strollers"],
    ],
  },
  pet: {
    title: "How consistent is one feeder setting?",
    hint: "Zero a kitchen scale with the empty bowl. Run the same program three times into the empty bowl, weighing each batch separately. Keep kibble and hopper level similar. Enter a zero if a run fails.",
    fields: [
      ["First run · g", 19, 0, 5000, 1],
      ["Second run · g", 23, 0, 5000, 1],
      ["Third run · g", 18, 0, 5000, 1],
    ],
    paths: [
      [
        "Check the portion setting",
        "guides/automatic-feeder-portion-size-guide",
      ],
      [
        "Troubleshoot the food path",
        "guides/automatic-feeder-cleaning-checklist",
      ],
    ],
  },
};
const fmt = (n: number) => String(Number(n.toFixed(2)));
export function calculate(room: Room, values: string[]) {
  const fields = problems[room].fields;
  if (
    values.length !== fields.length ||
    fields.some(([, , min, max, decimals = 0], i) => {
      const raw = values[i];
      return (
        !/^\d+(\.\d+)?$/.test(raw) ||
        (raw.split(".")[1]?.length ?? 0) > decimals ||
        Number(raw) < min ||
        Number(raw) > max
      );
    })
  )
    return null;
  const [a, b, c, d, e, f] = values.map(Number);
  if (room === "network") {
    const used = 1 + a + b,
      n = used + c;
    const free = 5 - used;
    return {
      value: n + (n === 1 ? " port" : " ports"),
      label: "Including one uplink",
      rows: [
        ["Uplink", 1],
        ["Mesh", a],
        ["Other", b],
        ["Spare", c],
      ] as [string, number][],
      note:
        a + b === 0
          ? "There are no active endpoints in this plan. Check unused router sockets before buying a switch."
          : (free < 0
              ? "A five-port unit leaves " + -free + (free === -1 ? " cable unplugged." : " cables unplugged.")
              : "After connecting everything, a five-port unit has " +
                free +
                (free === 1 ? " free port." : " free ports.")) +
            (n > 5 && n <= 8
              ? " Eight ports cover this plan with " +
                (8 - n) +
                " beyond your reserve."
              : n > 8
                ? " Even eight ports fall short. Look for at least " +
                  n +
                  " usable sockets."
                : " That covers your reserve.") +
            " Check link rates and any PoE needs separately.",
    };
  }
  if (room === "smarthome") {
    const start = Math.round(a * 100),
      fee = Math.round(b * 100),
      local = Math.round(c * 100);
    const total = start + fee * d,
      delta = total - local;
    const when =
      fee && start < local
        ? " The plan reaches or exceeds the local cost in month " +
          Math.ceil((local - start) / fee) +
          "."
        : "";
    return {
      value: delta === 0 ? "Even" : "$" + (Math.abs(delta) / 100).toFixed(2),
      label:
        delta === 0
          ? "Same outlay"
          : (delta > 0 ? "Local setup" : "Plan setup") + " costs less",
      rows: [
        ["Plan · $", total / 100],
        ["Local · $", c],
      ] as [string, number][],
      note:
        "Over " +
        d +
        (d === 1 ? " month, recording adds $" : " months, recording adds $") +
        ((fee * d) / 100).toFixed(2) +
        "." +
        when +
        " Assumes flat charges and no trials, tax or replacements. Compare clip retrieval and what survives theft before choosing.",
    };
  }
  if (room === "homeoffice") {
    const span = Math.round((a + b + c) * 10) / 10;
    return {
      value: fmt(span) + " in",
      label: "Required width",
      rows: [
        ["48 in desk", 48],
        ["Your span", span],
        ["55 in desk", 55],
      ] as [string, number][],
      note:
        [48, 55]
          .map(
            (w) =>
              w +
              " in leaves " +
              (w < span
                ? "a " + fmt(span - w) + " in shortfall"
                : fmt(w - span) + " in to spare") +
              ".",
          )
          .join(" ") +
        " This assumes flat, straight screens. Trace both stand bases and the keyboard at working depth before ordering.",
    };
  }
  if (room === "baby") {
    const dims = ["Width", "Height", "Depth"];
    const gaps = [a - d, b - e, c - f].map((n) => Math.round(n * 10) / 10);
    const limit = Math.min(...gaps);
    return {
      value: fmt(Math.abs(limit)) + " in",
      label:
        dims[gaps.indexOf(limit)] + (limit < 0 ? " shortfall" : " clearance"),
      rows: gaps.map((n, i) => [dims[i] + " · in", n] as [string, number]),
      note:
        (limit < 0
          ? "That orientation misses. Swap the folded width and depth to check a quarter turn."
          : limit === 0
            ? "A flush fit leaves no room for fingers or trim."
            : "All three dimensions clear on paper.") +
        " Test a box the same size through the opening with the seats in use and check the hatch closes. This only checks cargo space.",
    };
  }
  const low = Math.min(a, b, c),
    high = Math.max(a, b, c);
  return {
    value: fmt(high - low) + " g",
    label: "Spread across three runs",
    rows: [
      ["First · g", a],
      ["Second · g", b],
      ["Third · g", c],
    ] as [string, number][],
    note:
      (low === 0
        ? "A missed drop can disappear in an average. Check the chute and power, then retest under supervision."
        : "Mean " +
          ((a + b + c) / 3).toFixed(1) +
          " g. Lowest " +
          low +
          " g, highest " +
          high +
          " g. Repeat after changing food or refilling the hopper.") +
      " This measures dispensing, not a feeding recommendation or proof of reliability.",
  };
}
