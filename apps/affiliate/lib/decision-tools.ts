export const decoPath = "/guides/deco-be63-ethernet-backhaul-setup";
export const tapoPath = "/guides/tapo-p125m-vs-p110m";
export const xfinityPath =
  "/guides/xfinity-gateway-bridge-mode-vs-own-router-guide";

export const ports = {
  BE63: [2.5, 2.5, 2.5, 2.5],
  BE25: [2.5, 2.5],
  BE67: [10, 2.5, 1],
  BE85: [10, 10, 2.5, 2.5], // shared RJ45 / SFP+ counts once
} as const;
export const feeds = {
  unknown: "I need to check",
  routing: "Gateway or router with DHCP",
  bgw: "AT&T BGW320 routing normally",
  xfi: "Xfinity gateway routing normally",
  handoff: "Modem, ONT or bridge only",
  bridge: "Xfinity in bridge mode",
  passthrough: "AT&T IP Passthrough to main Deco",
  special: "Other or unverified passthrough",
};
export const layouts = {
  unknown: "I need to trace the cables",
  main: "Direct to main Deco",
  downstream: "Switch on main Deco LAN",
  gateway: "Direct to gateway LAN",
  upstream: "Switch on gateway LAN, beside main Deco",
  loop: "Two paths back to the same LAN",
};
export type Wiring = {
  mode: "router" | "ap" | "unknown";
  feed: keyof typeof feeds;
  layout: keyof typeof layouts;
  model: keyof typeof ports;
  nodes: number;
  clients: number;
  capacity: number;
  lan: number;
};
export const initialWiring: Wiring = {
  mode: "unknown",
  feed: "unknown",
  layout: "unknown",
  model: "BE63",
  nodes: 1,
  clients: 0,
  capacity: 5,
  lan: 0,
};
export const usesSwitch = (a: Wiring) =>
  a.layout === "downstream" || a.layout === "upstream";
export const usesGatewayPorts = (a: Wiring) =>
  a.layout === "gateway" || a.layout === "upstream";
export function wiringHash(a: Wiring) {
  return (
    "#wiring-v1=" +
    [
      a.mode,
      a.feed,
      a.layout,
      a.model,
      a.nodes,
      a.clients,
      usesSwitch(a) ? a.capacity : 0,
      usesGatewayPorts(a) ? a.lan : 0,
    ].join(".")
  );
}
export function readWiring(hash: string): Wiring | undefined {
  if (!hash.startsWith("#wiring-v1=") || hash.length > 100) return;
  const parts = hash.slice("#wiring-v1=".length).split(".");
  const [mode, feed, layout, model, ...numbers] = parts;
  const [nodes, clients, capacity, lan] = numbers.map(Number);
  if (
    parts.length !== 8 ||
    !["router", "ap", "unknown"].includes(mode) ||
    !Object.hasOwn(feeds, feed) ||
    !Object.hasOwn(layouts, layout) ||
    !Object.hasOwn(ports, model) ||
    !numbers.every((v) => /^(0|[1-9][0-9]?)$/.test(v)) ||
    nodes < 1 ||
    nodes > 6 ||
    clients > 16 ||
    ![0, 4, 5, 8, 10, 12, 16, 24].includes(capacity) ||
    lan > 12
  )
    return;
  const parsed = {
    mode,
    feed,
    layout,
    model,
    nodes,
    clients,
    capacity,
    lan,
  } as Wiring;
  if (hash === wiringHash(parsed)) return parsed;
}

export const routerDiagram = [
  "Modem / ONT",
  "Main Deco · router",
  "LAN switch (optional)",
  "Satellites",
];
export const apDiagram = [
  "Router with DHCP",
  "LAN switch (optional)",
  "Main Deco + satellites",
];
export function checkWiring(a: Wiring) {
  const res = (
    status: "keep" | "adjust" | "unknown",
    title: string,
    detail: string,
    diagram: string[] = [],
    budget: string[] = [],
    short = false,
  ) => ({ status, title, detail, diagram, budget, short });
  const routing = ["bgw", "xfi", "routing"].includes(a.feed);
  if (a.layout === "loop")
    return res(
      "adjust",
      "Remove the parallel cable path",
      "Use a single Ethernet path per node. Isolate one branch and check it before reconnecting the others.",
    );
  if (a.feed === "unknown" || a.mode === "unknown" || a.feed === "special")
    return res(
      "unknown",
      "Confirm who routes first",
      "Check Operation Mode in the Deco app and DHCP on the upstream device. For BGW320 IP Passthrough, verify the selected device and the WAN address received by the main Deco. Leave settings unchanged until confirmed.",
    );
  if (a.mode === "ap" && !routing)
    return res(
      "adjust",
      "An access point needs a router",
      "No upstream LAN with DHCP is confirmed here. Check for an active router before the access point. A modem, bridge or passthrough handoff alone cannot serve that role.",
    );
  if (a.mode === "router" && usesGatewayPorts(a))
    return res(
      "adjust",
      "Move the satellites behind the main Deco",
      "Keep the WAN connection separate. Connect each satellite to the main Deco LAN or to a switch fed only by that LAN. Then check the port count again.",
      routerDiagram,
    );
  if (a.mode === "router" && routing)
    return res(
      "adjust",
      "Check for double NAT",
      "The cable path can work behind another router, but two routing layers can affect games and port forwarding. For one LAN, keep the gateway routing and review Deco AP mode, or confirm an ISP-supported handoff to the main Deco.",
    );
  if (a.layout === "unknown")
    return res(
      "unknown",
      "Trace one satellite cable",
      "Follow it through the wall jack or patch panel to the first switch or router. Identify the switch uplink, then repeat for each branch.",
    );
  const upstream = usesGatewayPorts(a),
    sw = usesSwitch(a);
  const root = routing
    ? "Router LAN"
    : a.feed === "passthrough"
      ? "BGW320 · verified passthrough"
      : "Modem / bridge";
  const main = a.model + (routing ? " · main AP" : " · router");
  const ends =
    a.nodes +
    " satellite" +
    (a.nodes === 1 ? "" : "s") +
    (a.clients
      ? " + " + a.clients + " device" + (a.clients === 1 ? "" : "s")
      : "");
  const diagram = [
    root,
    ...(upstream ? [] : [main]),
    ...(sw ? ["Switch"] : []),
    upstream ? main + " + " + ends : ends,
  ];
  // All clients are on the fan-out device. In AP mode on a shared switch
  // both the gateway uplink and the main AP consume a switch port.
  const demand = a.nodes + a.clients;
  const rows: [string, number, number][] = [
    [
      "Main " + a.model,
      1 + (upstream ? 0 : sw ? 1 : demand),
      ports[a.model].length,
    ],
  ];
  if (upstream) rows.push(["Router LAN", sw ? 1 : 1 + demand, a.lan]);
  if (sw) rows.push(["Switch", demand + (upstream ? 2 : 1), a.capacity]);
  const budget = rows.map(
    ([name, need, have]) =>
      name +
      " · " +
      need +
      " required" +
      (!have
        ? " / capacity unknown"
        : " / " +
          have +
          " available · " +
          (need > have ? need - have + " short" : have - need + " free")),
  );
  const deficit = rows.find(([, need, have]) => have && have < need);
  if (deficit)
    return res(
      "adjust",
      deficit[0] + " needs more ports",
      "Move a client to a spare LAN port elsewhere or reduce the branches. If all cables must meet here, allow at least " +
        deficit[1] +
        " usable ports at this point, including the uplink.",
      diagram,
      budget,
      true,
    );
  if (rows.some(([, , have]) => !have))
    return res(
      "unknown",
      "Check available ports",
      "The routing path fits. Count usable sockets at the branch point, including the connections shown here.",
      diagram,
      budget,
    );
  return res(
    "keep",
    "This layout fits",
    "Keep your equipment if the links are stable. Add the nodes in the Deco app first, then wire one satellite and confirm Ethernet in its connection details. Repeat one at a time.",
    diagram,
    budget,
  );
}

export const plugs = {
  P110M: {
    asin:"B0DKG52WQ4",
    single:"https://www.tp-link.com/us/home-networking/smart-plug/tapo-p110m/v1%20%281-pack%29/",
    slug: "tapo-p110m-energy-monitoring-smart-plug",
    pack: 4,
    feature: "Energy monitoring",
    detail: "See usage history in Tapo.",
  },
  P125M: {
    asin:"B0BXMNJDW3",
    single:"https://www.tp-link.com/us/home-networking/smart-plug/tapo-p125m/v1.20%20%281-pack%29/",
    slug: "tapo-p125m-matter-smart-plug",
    pack: 3,
    feature: "Compact control",
    detail: "Switch lights and set schedules.",
  },
};
export type Need = "energy" | "platform" | "control" | "keep";
export function pickPlug(need: Need, fit: boolean, count: number) {
  if (need === "keep")
    return {
      id: "keep" as const,
      title: "Keep the plug you have",
      detail:
        "If your current routines work and you need no extra readings, a Matter logo alone is little reason to replace it.",
    };
  if (need === "platform")
    return {
      id: "verify" as const,
      title: "Verify the readings first",
      detail:
        "P110M records energy in Tapo. Check that your controller, integration and firmware expose the measurement you need, such as cumulative kWh. Test one device before committing to a pack.",
    };
  if (!fit)
    return {
      id: "verify" as const,
      title: "Check the outlet and load first",
      detail:
        "Measure clearance beside your other adapter. Check the appliance instructions, startup load and US plug label. Skip the purchase if compatibility is uncertain.",
    };
  const id = need === "energy" ? "P110M" : "P125M",
    pack = plugs[id].pack;
  const budget =
    count < pack
      ? "You only need " +
        count +
        ". Look for a smaller matching pack before paying for extras."
      : count === pack
        ? "This pack matches your outlet count."
        : "A single pack leaves " +
          (count - pack) +
          " outlet(s) uncovered. Compare pack combinations by the cost of covering all " +
          count +
          ".";
  return {
    id,
    title: count === pack ? id + " · " + pack + " outlets" : id + " fits the job, check pack size",
    detail: plugs[id].detail + " " + budget,
  };
}
