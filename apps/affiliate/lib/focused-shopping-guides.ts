import type { Guide } from "./types";

// December 5 follow-up. Existing URLs, offer identities and safety limits remain.
export function focusedShoppingGuide(guide:Guide):Guide {
  if(guide.site==="network"&&guide.slug==="deco-be63-vs-be67-vs-be85-buying-guide") return {...guide,
    title:"Deco BE63 vs BE67 vs BE85: Which Ports Do You Need?",
    dek:"Compare the US models by usable Ethernet ports, wired backhaul and equal pack sizes. Map your WAN and LAN before paying for 10GbE.",
    searchQuestion:"BE63, BE67 or BE85: what changes on your wired path?",
    quickAnswer:"BE63 gives each unit four 2.5GbE ports. BE67 adds one 10GbE port, alongside one 2.5GbE and one Gigabit port; using 10GbE for WAN leaves 2.5GbE as its fastest wired LAN port. BE85 has two 10GbE-class ports, including a shared RJ45/SFP+ combo, plus two 2.5GbE ports. Choose the port map your actual WAN, backhaul and clients need, compare equal packs, and keep an adequate existing mesh.",
    updatedAt:"December 5, 2026",
    sections:guide.sections.map(section=>section.heading==="Start with the wired path"?{...section,body:"Draw the modem or ONT, main Deco, switch, satellite and wired client. Assign one WAN port, then count the remaining LAN ports and their rates. A 10GbE label on one port does not establish a 10GbE path through the router. Keep a working 2.5GbE network when that meets the job."}:section.heading==="Do not buy aggregate speed without clients"?{...section,body:"Wi-Fi class is a sum of advertised radio rates, not the speed of one phone or laptop. Client support, walls, interference and the backhaul path can change the result. This guide compares documented connections; it does not rank measured home coverage or throughput."}:section),
    editorialMethod:[...(guide.editorialMethod??[]),"December 5, 2026: current US TP-Link BE63, BE67 and BE85 Ethernet specifications rechecked; WAN/LAN allocation and next-step navigation clarified. Existing listing and price evidence dates are unchanged. No throughput test or stock check was performed."],
  };
  if(guide.site==="network"&&guide.slug==="xfinity-gateway-bridge-mode-vs-own-router-guide") return {...guide,
    dek:"Keep Xfinity routing, use your own router in bridge mode, or plan a separate modem. Compare the wiring and feature losses before changing settings.",
    updatedAt:"December 7, 2026",
    editorialMethod:[...(guide.editorialMethod??[]),"December 7, 2026: added a local all-in bill and equipment-cost worksheet; no plan prices or customer-account eligibility are assumed.","December 5, 2026: Xfinity's current bridge-mode instructions rechecked. Added a three-route wiring summary and direct next steps; no account, service or equipment changes were made."],
  };
  if(guide.site==="smarthome"&&guide.slug==="aqara-hub-m3-home-assistant-matter-guide") return {...guide,
    title:"Aqara M3 & Home Assistant: Bridge Setup and Missing Devices",
    dek:"Separate M3 Zigbee bridging from native Matter and FP2 HomeKit paths. Check missing devices and features before replacing a working integration.",
    searchQuestion:"Should this device go through M3 or connect directly?",
    quickAnswer:"Use M3's Matter bridge for supported Aqara Zigbee devices. A native Matter device can join Home Assistant directly; a Thread model also needs a reachable Thread border router. FP2 follows the separately documented HomeKit path. If a device or feature is missing after adding M3, check its exact bridge exposure and Home Assistant support before resetting anything or buying another hub.",
    updatedAt:"December 10, 2026",
    editorialMethod:[...(guide.editorialMethod??[]),"December 5, 2026: current Home Assistant Matter bridge guidance and Aqara M3 developer documentation rechecked. Added route selection and missing-device checks. The earlier exact-sensor evidence dates and untested firmware/entity limits remain unchanged.","December 10, 2026: added the existing FP300 model to the device matrix after reviewing its official support-linked English manual. Separated protocol choice, mode-dependent controls and the settings/data-loss warning. Other sensors retain their earlier source dates; no new pairing, firmware compatibility or retailer check is claimed."],
  };
  return guide;
}
