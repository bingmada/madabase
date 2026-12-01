export type XfinityPlanInput = {
  goal: string;
  router: string;
  features: string;
  apMode: string;
  service: string;
};

export type XfinityPlan = {
  id: string;
  title: string;
  summary: string;
  steps: string[];
};

export const xfinitySource = "https://www.xfinity.com/support/articles/wireless-gateway-enable-disable-bridge-mode";

export function xfinitySetupPlan(input: XfinityPlanInput): XfinityPlan {
  if (input.goal === "keep") return {
    id: "keep-gateway",
    title: "Keep the working gateway setup",
    summary: "No equipment purchase or bridge-mode change is needed for the goal you selected.",
    steps: ["Keep the current routing and private Wi-Fi settings.", "Revisit the choice only if you identify a coverage, control or service requirement the current setup cannot meet."],
  };
  if (input.goal === "coverage") return {
    id: "coverage-first",
    title: "Check placement and a supported access-point path first",
    summary: "Coverage alone does not establish a need for bridge mode or a replacement modem.",
    steps: ["Identify the weak room and check the current gateway position and available wired paths.", "If adding your own access point or mesh, confirm that exact model supports access-point mode and check what features that mode removes.", "Keep one routing layer. Do not connect another device in router mode merely to improve coverage."],
  };
  if (input.goal === "replace") return input.service === "checked" ? {
    id: "replacement-plan",
    title: "Build the exact approved modem-and-router plan",
    summary: "Replacing the gateway is a separate service and equipment decision. This checklist does not verify your account or approve a modem.",
    steps: ["Keep the approval record for the exact modem, service address, speed tier and any voice service.", "Provide a separate router and Wi-Fi equipment; a modem-only device does not supply them.", "Confirm current plan, activation and equipment-return terms with Xfinity before ordering or returning a working gateway."],
  } : {
    id: "check-service",
    title: "Resolve the service check before buying a modem",
    summary: "A comparison page or DOCSIS label does not establish approval for your actual service.",
    steps: ["Check Xfinity's current approved-device information for your address and speed tier.", "Confirm voice-service requirements and your current equipment and plan terms.", "Keep the gateway while those checks are incomplete; wanting different Wi-Fi does not by itself require a new modem."],
  };
  if (input.goal !== "own-router") return {
    id: "choose-goal", title: "Choose the change you need", summary: "Start with a concrete problem before choosing equipment.", steps: [],
  };
  if (input.router !== "yes") return {
    id: "check-router",
    title: "Confirm the separate router before enabling bridge mode",
    summary: "Bridge mode turns off gateway routing and private Wi-Fi. Have the replacement routing and Wi-Fi path ready first.",
    steps: ["Identify the exact separate router and its WAN connection instructions.", "Keep the gateway in its current mode until the separate equipment and recovery steps are ready."],
  };
  if (input.features === "activated-extenders") return {
    id: "extender-conflict",
    title: "Resolve the activated Xfinity Extenders first",
    summary: "Xfinity says bridge mode cannot be enabled when its WiFi Extenders are already activated.",
    steps: ["Keep gateway routing enabled for now.", "Follow Xfinity's instructions for your activated Extenders before changing this setup. Do not assume unplugging them clears activation."],
  };
  if (input.features === "keep") return input.apMode === "yes" ? {
    id: "access-point",
    title: "Keep gateway routing; check your router's access-point mode",
    summary: "This is the path to investigate when the gateway features you need conflict with bridge mode.",
    steps: ["Use the exact router manufacturer's access-point instructions and port plan.", "Check that each required Xfinity feature works with the proposed topology, and check which features the separate router loses in AP mode.", "Keep the gateway as the router rather than running two routing layers."],
  } : {
    id: "check-ap-mode",
    title: "Keep the required gateway features while resolving the router mode",
    summary: "Bridge mode removes Xfinity network personalization, Extender use and CyberSecure access. Your stated requirements are not yet reconciled.",
    steps: ["Check whether your exact separate router supports an appropriate access-point mode.", "If it does not, keep the working gateway or reconsider which routing features you actually need. Do not enable bridge mode to bypass this conflict."],
  };
  if (input.features !== "not-needed") return {
    id: "check-features",
    title: "Check Xfinity feature dependencies first",
    summary: "The missing feature check can change which topology is appropriate.",
    steps: ["Check for activated Xfinity WiFi Extenders and whether you need CyberSecure or gateway network personalization.", "Keep the existing setup until you can confirm which features may be removed."],
  };
  return {
    id: "bridge-plan",
    title: "Prepare one separate router behind the bridged gateway",
    summary: "The gateway keeps its modem role. Your separate router takes over routing and private Wi-Fi; this remains a plan to verify on your actual equipment.",
    steps: ["Record the current settings and follow Xfinity's current Admin Tool access instructions before changing anything.", "Connect the separate router's WAN port to the gateway. Only one device may connect directly to the gateway in bridge mode; put household clients behind your router.", "Verify internet access and the separate router's Wi-Fi before moving every client. Keep an Ethernet-connected way to disable bridge mode if recovery is needed.", "On supported gateways, the separate Xfinity Home Hotspot is not disabled by bridge mode. Manage it separately if required."],
  };
}
