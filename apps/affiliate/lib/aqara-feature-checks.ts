export const aqaraFeatureCheckedAt = "December 1, 2026";
export const homeAssistantMatter = "https://www.home-assistant.io/integrations/matter";
export const aqaraM3Bridge = "https://opendoc.aqara.com/en/docs/AqaraDevice/Hub-M3.html";

// Manufacturer capabilities and integration paths are distinct from a tested
// entity inventory. Never promote a documented sensor feature to a guaranteed
// Home Assistant entity or invent a minimum firmware version.
export const aqaraFeatureChecks = [
  {
    id: "door-p2", name: "Door and Window Sensor P2", identity: "P2 · native Matter over Thread",
    path: "Add or share the sensor directly to Home Assistant Matter, with a reachable Thread border router. M3 is not required solely as a Zigbee-to-Matter bridge for this device.",
    documented: "The manufacturer documents open/closed detection and native Matter support.",
    verify: "Open and close the actual door and confirm the contact state and your automation trigger in Home Assistant.",
    notAssumed: "Tamper, sensitivity and programmable-button features are not guaranteed to appear in Home Assistant simply because basic contact detection works.",
    sources: [{ label: "Aqara P2 documentation", href: "https://www.aqara.com/en/product/door-and-window-sensor-p2/" }],
  },
  {
    id: "motion-p2", name: "Motion and Light Sensor P2", identity: "P2 · native Matter over Thread",
    path: "Use the sensor's Matter commissioning or sharing flow with Home Assistant and a reachable Thread border router; do not treat it as a Zigbee child device.",
    documented: "Aqara describes motion and light sensing with Matter-over-Thread connectivity.",
    verify: "Check motion and light readings separately in Home Assistant, then test the actual threshold and clear-state behavior your automation needs.",
    notAssumed: "A sensitivity setting, detection timeout or a light-threshold example in Aqara Home does not establish the same control or behavior in Home Assistant.",
    sources: [{ label: "Aqara Motion and Light P2", href: "https://us.aqara.com/products/motion-and-light-sensor-p2" }],
  },
  {
    id: "door-t1", name: "Door and Window Sensor T1", identity: "DW-S03D · Zigbee 3.0",
    path: "For the M3 route, keep the sensor on Aqara Zigbee and add the hub's Matter bridge to Home Assistant. The T1 does not become a Thread sensor.",
    documented: "Aqara identifies this exact model as a Zigbee contact sensor; M3 documents bridging supported Aqara Zigbee devices to Home Assistant.",
    verify: "Confirm that this child device is offered by your M3 bridge and that open/closed state changes reach Home Assistant before replacing an existing integration.",
    notAssumed: "The cited sources do not certify this exact sensor, hub firmware and Home Assistant version combination or every alarm/history feature.",
    sources: [{ label: "Aqara T1 model specification", href: "https://www.aqara.com/en/product/door-and-window-sensor-t1/door-and-window-sensor-t1-specs/" }, { label: "Aqara T1 manual", href: "https://www.aqara.com/wp-content/uploads/2023/10/Door-and-Window-Sensor-T1_UM.pdf" }],
  },
  {
    id: "temperature-t1", name: "Temperature and Humidity Sensor T1", identity: "TH-S02D · Zigbee 3.0",
    path: "Check the M3 Matter bridge's exposed child devices while retaining the sensor's Aqara Zigbee pairing.",
    documented: "The exact T1 specification lists temperature, humidity and atmospheric-pressure measurement.",
    verify: "Inventory temperature, humidity and pressure separately in Home Assistant. Check values and update behavior against Aqara Home; a sensor's measurement capability is not a bridge feature list.",
    notAssumed: "Pressure, battery history, calibration and reporting controls remain unverified for this exact Matter bridge path. Do not order on the assumption that every field transfers.",
    sources: [{ label: "Aqara T1 model and measurements", href: "https://www.aqara.com/en/product/temperature-and-humidity-sensor-t1/temperature-and-humidity-sensor-t1-specs/" }],
  },
  {
    id: "presence-fp300", name: "Presence Multi-Sensor FP300", identity: "FP300 · choose Matter over Thread or Aqara Zigbee",
    checkedAt: "December 10, 2026",
    path: "For native Matter, use Home Assistant's Matter path with a Matter controller and reachable Thread border router. M3 is not required solely as a Zigbee-to-Matter bridge for that route. For Aqara Zigbee, pair to a supported Aqara hub and check the exact child-device exposure before relying on its M3 Matter bridge.",
    documented: "Aqara documents presence, temperature, humidity and ambient-light sensing. The manual labels detection-range adjustment and manual AI Spatial Learning as Zigbee-mode controls; Matter mode performs spatial learning automatically.",
    verify: "Record the selected protocol and versions. Check presence and absence, then each environmental reading needed by your automation in Home Assistant. Confirm settings in the actual integration before moving a working rule.",
    changeWarning: "Switching Thread/Zigbee protocols clears device settings and data according to the FP300 manual. Save the working configuration and plan to check pairing and automations again before making that change.",
    notAssumed: "The sensor's measurements do not guarantee every entity or control through an M3 bridge or another integration. Manual learning, detection-range and reporting controls are not established as Home Assistant controls. No pairing, detection-reliability or battery-life test is claimed here.",
    modelHref: "/reviews/aqara-presence-multi-sensor-fp300",
    sources: [{ label: "Aqara FP300 support and current manual links", href: "https://store-support.aqara.com/products/multi-presence-sensor-fp300" }, { label: "FP300 English manual: controller roles and protocol switching", href: "https://cdn.shopify.com/s/files/1/0710/9220/7830/files/Presence_Multi-Sensor_FP300_User_Manual-EN.pdf?v=1762828282" }, { label: "Home Assistant Matter path", href: homeAssistantMatter }],
  },
  {
    id: "presence-fp2", name: "Presence Sensor FP2", identity: "FP2 · Wi-Fi / HomeKit path in the cited manual",
    path: "Investigate Home Assistant's HomeKit Device integration. Aqara's FP2 manual describes Home Assistant use without another hub; this is a different path from M3 Zigbee bridging.",
    documented: "The FP2 manual describes multiple exposed presence sensors and setup in Aqara Home.",
    verify: "Configure the required zones in Aqara Home, then check the actual entities and zone transitions in Home Assistant using its HomeKit Device instructions.",
    notAssumed: "Do not transfer FP300 instructions to FP2 or assume a firmware-dependent Matter path, fall alerts or every vendor feature. Preserve an existing working controller setup before changing pairing.",
    sources: [{ label: "Aqara FP2 manual", href: "https://www.aqara.com/wp-content/uploads/2023/06/Presence-Sensor-FP2_User-Manual.pdf" }, { label: "Home Assistant HomeKit Device", href: "https://www.home-assistant.io/integrations/homekit_controller" }],
  },
] as const;
