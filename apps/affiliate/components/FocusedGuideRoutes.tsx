import Link from "next/link";
import type { SiteKey } from "@/lib/types";

export function FocusedGuideRoutes({site,slug}:{site:SiteKey;slug:string}) {
  if(site==="network"&&slug==="xfinity-gateway-bridge-mode-vs-own-router-guide") return <section className="focused-guide-routes" aria-label="Choose your Xfinity wiring route">
    <h2>Which equipment is doing the routing?</h2>
    <div className="focused-route-grid">
      <article><h3>Keep gateway routing</h3><p className="focused-route-path">Xfinity gateway → home devices</p><p>Keep a working setup. For a coverage gap, check placement or a supported access-point arrangement.</p><a href="#xfinity-setup-planner">Check the coverage or keep-current path ↓</a></article>
      <article><h3>Use your own router</h3><p className="focused-route-path">Bridged gateway → router WAN → devices</p><p>Connect only your router directly to the bridged gateway. Check activated Extenders and feature losses first.</p><a href="#xfinity-setup-planner">Build the bridge-mode checklist ↓</a></article>
      <article><h3>Replace the gateway</h3><p className="focused-route-path">Approved modem → router → devices</p><p>This is a separate purchase decision. Confirm current address, speed-tier, voice and plan requirements.</p><Link href="/best/best-cable-modems-for-xfinity-spectrum-cox">Compare modem requirements →</Link></article>
    </div><p className="focused-route-note">US Xfinity guidance. These are wiring plans, not speed-test results. <a href="https://www.xfinity.com/support/articles/wireless-gateway-enable-disable-bridge-mode">Official mode and feature limits</a>, rechecked December 5, 2026.</p>
  </section>;
  if(site==="network"&&slug==="deco-be63-vs-be67-vs-be85-buying-guide") return <section className="focused-guide-routes" aria-label="Choose the next Deco decision">
    <h2>Choose the port path, then the pack</h2><div className="focused-route-grid">
      <article><h3>Mostly 1–2.5GbE equipment</h3><p>Start with BE63&apos;s four 2.5GbE ports per unit. Count WAN, wired clients and satellite links separately.</p><a href="#guide-comparison">Compare all three port maps ↓</a></article>
      <article><h3>A defined 10GbE link</h3><p>Map BE67&apos;s single 10GbE port before assigning WAN. BE85&apos;s shared RJ45/SFP+ socket is one port, not two.</p><a href="#worked-examples">See the WAN/LAN examples ↓</a></article>
      <article><h3>Unsure how many units</h3><p>Choose node count from the layout and a usable backhaul path. A larger pack is a separate decision from a faster model.</p><Link href="/guides/deco-be63-be67-two-pack-vs-three-pack">Choose two or three units →</Link></article>
    </div><p className="focused-route-note">A Deco supplies routing and Wi-Fi; it does not replace a cable modem. <Link href="/guides/xfinity-gateway-bridge-mode-vs-own-router-guide">Using an Xfinity gateway?</Link> Choose its routing mode before connecting the mesh.</p>
  </section>;
  if(site==="smarthome"&&slug==="aqara-hub-m3-home-assistant-matter-guide") return <section className="focused-guide-routes" aria-label="Choose your Aqara integration path">
    <h2>Start with the device&apos;s own protocol</h2><div className="focused-route-grid">
      <article><h3>Aqara Zigbee device</h3><p className="focused-route-path">Sensor → M3 Zigbee → Matter bridge → HA</p><p>The child stays on Zigbee. Check that M3 exposes the exact device and required function.</p><a href="#aqara-feature-check">Check T1 sensor paths ↓</a></article>
      <article><h3>Native Matter device</h3><p className="focused-route-path">Device → Home Assistant Matter</p><p>Thread models also need a reachable border router. A bridge is not automatically required for a P2 sensor.</p><a href="#aqara-feature-check">Check P2 sensor paths ↓</a></article>
      <article><h3>FP2 or a missing feature</h3><p>Use the documented FP2 HomeKit path separately. A missing value is not proof that another M3 will fix it.</p><a href="#aqara-missing-devices">Check where the failure starts ↓</a></article>
    </div><details className="focused-route-troubleshooting" id="aqara-missing-devices"><summary>M3 appears, but a child device or feature is missing</summary><ol><li>Confirm the child works in Aqara Home first.</li><li>Check whether the exact model and function are exposed by M3&apos;s Matter bridge.</li><li>Compare Home Assistant&apos;s created devices, entities and supported Matter types.</li><li>Record M3 firmware, child firmware, Home Assistant and Matter Server versions. Keep the working integration while a required feature remains unresolved.</li></ol><p>If the bridge itself cannot be added, check the fresh sharing code, Matter integration, IPv6 and local discovery first. Do not publish pairing codes.</p></details><p className="focused-route-note"><a href="https://www.home-assistant.io/integrations/matter/">Home Assistant bridge guidance</a> and <a href="https://opendoc.aqara.com/en/docs/AqaraDevice/Hub-M3.html">Aqara M3 roles</a>, rechecked December 5, 2026. Exact sensor references and untested feature limits remain below.</p>
  </section>;
  return null;
}
