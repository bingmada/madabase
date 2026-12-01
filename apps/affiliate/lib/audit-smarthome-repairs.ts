import type { Guide, Product, Roundup } from "./types";

// December 1 review: these are individually authored edits to the audited
// decisions. They neither qualify an offer nor substitute one product identity.
const editedAt = "December 1, 2026";
const xSenseProductUrl = "https://www.x-sense.com/products/x-sense-sws0a41-wireless-wifi-water-leak-detector-kit";
const xSenseOldManual = "https://cdn.shopify.com/s/files/1/0115/9223/7122/files/Manual_SWS0A41_20241025.pdf?v=1729822663";
const xSenseManual = "https://cdn.shopify.com/s/files/1/0115/9223/7122/files/sws0a-41-user-manual.pdf?v=1795662439";
const aqaraP1OldUrl = "https://www.aqara.com/us/product/door-and-window-sensor-p1/";
const aqaraSdkUrl = "https://opendoc.aqara.com/en/docs/SDKDevelopment/AndroidDevelopmentGuide/Equipmentcontrol/DeviceControlSDKSupportedDeviceList.html";
const appleMatterUrl = "https://support.apple.com/en-us/102135";
const oldEnergyStar = "https://www.energystar.gov/productfinder/product/certified-dehumidifiers/details/2370988/export/pdf";
const currentEnergyStar = "https://www.energystar.gov/productfinder/product/certified-dehumidifiers/details/4512369/export/pdf";

type OpenerEdit = {
  originalHeadings: readonly [string, string];
  heading: string;
  body: string;
};

// Only the two redundant opening sections are replaced. The separately named
// original-reference section and any subsequent facts remain in their order.
const openerEdits: Record<string, OpenerEdit> = {
  "smart-light-strips-buying-guide": {
    originalHeadings: ["Compare the desired appearance with L930-5", "Choose the appearance and whole run"],
    heading: "Choose the appearance and measure the complete run",
    body: "L930-5 is a 5 m / 16.4 ft RGBIC system with separate white LEDs and its own adapter and controller. Choose it when zonal color and white light suit the intended surface; a fixed 2700 K COB strip produces a different appearance. Measure the route and leave a dry, accessible indoor position for the supplied power and controls. More strip length does not establish better task lighting.",
  },
  "smart-light-strips-compatibility-and-fit-guide": {
    originalHeadings: ["Fit the L930-5 route before mounting or cutting", "Keep the supplied power system and cut limit together"],
    heading: "Pass the route, supplied power system and cutting limit together",
    body: "Measure the final L930-5 run before mounting or cutting, and follow the received hardware instructions with its supplied adapter and controller. The maker says cut-off pieces cannot be reused, so reject a plan that depends on reconnecting spare sections. Leave the power and controls dry and reachable: coating on the LEDs does not waterproof the other components. No generic 24 V driver, unsupported extension or native Matter capability is assumed.",
  },
  "smart-light-strips-ownership-cost-and-maintenance": {
    originalHeadings: ["Plan L930-5 upkeep as a complete separate system", "Leave a service and removal route"],
    heading: "Leave access for service and eventual removal",
    body: "Keep the L930-5 adapter and controller dry, ventilated and accessible under their instructions rather than sealing them into construction. A coated strip does not waterproof those parts. Follow the matching hardware's cleaning and mounting guidance, and check seller terms before cutting or attaching adhesive. Include removal or finish repair where the surface matters, and replace parts only with documented compatible ones. No fixed adhesive life or energy saving is promised.",
  },
  "smart-light-strips-setup-and-daily-workflow": {
    originalHeadings: ["Use the L930-5 route only for L930-5", "Plan the final placement before permanent mounting"],
    heading: "Establish the lighting before permanent mounting",
    body: "Confirm the complete 16.4 ft L930-5 power/control system, supported 2.4 GHz network and a dry position for the supplied adapter and controller. Use its own hardware instructions to check the useful lighting and controls before irreversible trimming or mounting. Cut pieces cannot be reused; do not plan to rejoin spare sections. Keep ordinary lighting available while choosing the final position and length.",
  },
  "smart-wall-switches-buying-guide": {
    originalHeadings: ["Choose the separate S505 only for a suitable on/off circuit", "Count independent circuits, not buttons in a photo"],
    heading: "Count the independent on/off circuits that need a switch",
    body: "The US S505 two-pack contains two independent single-pole on/off switches. Choose it only for useful circuits that pass qualified installation checks, including the actual permitted load, neutral and suitable box. It does not put two channels into one unknown mechanism, provide dimming or create a wired three-way kit. A second switch in the pack is not a reason to modify an otherwise suitable circuit.",
  },
  "smart-wall-switches-vs-alternatives": {
    originalHeadings: ["Compare the physical control and channel count honestly", "Choose the physical control point first"],
    heading: "Choose circuit control, dimming or individual bulb features",
    body: "S505 switches one suitable circuit on and off from its physical control. Choose a separately compatible dimmer for circuit brightness, or suitable smart bulbs when individual color and lamp settings matter and power can remain available. A plug-in lamp has its own control and load requirements. A Tapo wireless button and hub can add an automation input but cannot change mains topology. Keep a reliable ordinary switch when remote control adds no useful routine.",
  },
  "smart-wall-switches-compatibility-and-fit-guide": {
    originalHeadings: ["Pass each S505 US circuit and enclosure separately", "Have each US installation checked separately"],
    heading: "Have each circuit, load and enclosure checked separately",
    body: "Have a qualified installer match the supplied S505 US instructions to the actual load, supply, neutral, ground, copper conductors and suitable listed box. Box space and the complete circuit must be established professionally; two devices in one enclosure are not automatically an approved arrangement. Do not identify conductors by color alone or substitute ground for neutral. Package count and wall-plate appearance do not establish two-gang, dual-channel or wired multi-way compatibility.",
  },
  "smart-wall-switches-ownership-cost-and-maintenance": {
    originalHeadings: ["Own two independent controls only if two are useful", "Keep each circuit serviceable"],
    heading: "Keep each useful circuit identifiable and serviceable",
    body: "Include qualified installation and future service access in the cost of the S505 circuits actually needed. Record the load controlled by each switch and retain its US instructions; changing a lamp or connected load can require another electrical compatibility check. Maintain genuine firmware and household access, and distinguish ordinary wall operation from remote services. Abnormal heat, discoloration, noise or breaker trips need qualified attention. Leave the second switch unused when there is no useful supported circuit for it.",
  },
  "smart-wall-switches-setup-and-daily-workflow": {
    originalHeadings: ["Verify ordinary on/off before adding Matter or schedules", "Start with the ordinary wall action"],
    heading: "Verify ordinary wall control before adding schedules",
    body: "After qualified S505 installation, confirm that the intended load responds to ordinary wall on/off control. Then use genuine model-matched Tapo guidance or a compatible Matter controller on supported 2.4 GHz Wi-Fi. Keep the setup code private, name the circuit clearly and follow S505's own recovery guidance if needed. A separate hub-based wireless button does not turn this installation into a wired three-way circuit.",
  },
  "smart-blind-motors-buying-guide": {
    originalHeadings: ["Choose by the mechanism before choosing an app", "Include a bridge only for the control you need"],
    heading: "Buy for the blind's movement and the control actually needed",
    body: "Choose Blind Tilt only when rotating a supported horizontal-blind wand solves the task. The selected one-motor package includes a solar panel and no hub. Nearby Bluetooth phone control needs no hub; remote access or Apple Home through Matter needs the supported bridge path, firmware and available sub-device slots. Reuse a suitable existing bridge when possible, and distinguish plain Hub Mini from Hub Mini Matter Enabled. None of these controls makes Blind Tilt lift a roller or vertical shade.",
  },
  "smart-blind-motors-vs-alternatives": {
    originalHeadings: ["Compare tilt-only retrofit with tubular lifting", "Separate local tilt, remote access and full lifting"],
    heading: "Compare the actual movement before the app or bridge",
    body: "Blind Tilt changes slat angle on a supported horizontal blind and preserves the maker's documented manual wand route. It does not lift the blind. The GM25 reference is a tubular drive with a different tube, adapter, load and travel task. A compatible Matter bridge can expose documented Blind Tilt actions to another system, but it does not make the motor a Thread device or a lifting retrofit. Compare only solutions that provide the movement and control path actually required.",
  },
  "smart-blind-motors-compatibility-and-fit-guide": {
    originalHeadings: ["Measure the horizontal-blind wand and manual path", "Match the wand and practical service access"],
    heading: "Match the wand, mounting space and service access",
    body: "Check Blind Tilt's supported horizontal-blind mechanism, wand diameter and mounting space against the actual blind. Reject binding slats or a mechanism without a compatible tilt wand. Leave the documented mounting, charging, solar-panel and manual-control access usable. If remote or Matter control is required, separately confirm the exact bridge, firmware and remaining sub-device slots. These wand checks do not qualify the GM25 tubular motor or its roller-blind installation.",
  },
  "smart-blind-motors-ownership-cost-and-maintenance": {
    originalHeadings: ["Own the tilt system and its actual bridge", "Maintain the motor and bridge you actually use"],
    heading: "Maintain only the motor and bridge the routine uses",
    body: "Follow Blind Tilt's own rechargeable-power and solar-panel guidance, keeping charging access and manual wand operation usable without assuming a fixed charging interval. Nearby Bluetooth adds no hub to maintain; remote or Matter use adds the supported bridge and its firmware. Keep relevant labels and instructions so an unrelated motor's endpoint or reset sequence is not used. An adequate existing bridge need not be replaced, and a new one is unnecessary for nearby Bluetooth alone.",
  },
  "smart-blind-motors-setup-and-daily-workflow": {
    originalHeadings: ["Confirm manual tilt before adding remote routines", "Prove the intended control and fallback separately"],
    heading: "Establish ordinary tilt and the intended fallback first",
    body: "Follow the received Blind Tilt instructions for supported fit and calibration, then check ordinary slat movement and the documented manual wand route. Keep that control reachable before adding schedules. Nearby Bluetooth, a remote app command and a Matter automation use different paths, so verify the one the household needs. A hub's infrared-offline feature does not establish Blind Tilt outage behavior, and no Blind Tilt procedure qualifies the unresolved GM25 lifting installation.",
  },
  "whole-home-energy-monitors-buying-guide": {
    originalHeadings: ["Choose circuit detail only when it answers a real question", "Pay for circuit detail only when it changes a decision"],
    heading: "Pay for circuit detail only when it changes a decision",
    body: "Choose Vue 3 EMV3A-2P-16 when circuit-level trends justify qualified panel work and its cloud app is acceptable. The selected kit includes 16 branch sensors; have an electrician assess the service, conductor and CT fit, panel space and any additional coverage before ordering. Include installation and maintenance of the useful circuit map in the cost. Existing utility interval data may already answer a whole-home question without another panel device.",
  },
  "whole-home-energy-monitors-vs-alternatives": {
    originalHeadings: ["Compare cloud dashboards with the required data architecture", "Wired networking still uses the cloud"],
    heading: "Choose the measurement boundary and data path together",
    body: "Vue 3 uses Emporia's cloud app over either Wi-Fi or Ethernet; its wired port does not provide direct local Home Assistant access. Existing utility data may answer a whole-home question, while a correctly rated plug meter addresses a single plug-in load. The eMonHub HAParent bundle has a separate unresolved firmware and data-path question. Neither Vue 3's Ethernet connection nor its panel documentation qualifies that bundle as an equivalent local-data route.",
  },
  "whole-home-energy-monitors-compatibility-and-fit-guide": {
    originalHeadings: ["Have the actual panel and selected CT kit assessed", "Have the professional match the kit and the enclosure"],
    heading: "Have the professional assess the actual panel and CT kit",
    body: "Have a qualified professional match Vue 3 to the service type, conductor access, CT size, required channels, enclosure space and physical routing. A compatible service label does not guarantee space for the installation, and turning off the main breaker does not establish that incoming service conductors are dead. Plan the supported network route and acceptable cloud access before arranging work. None of these checks supplies the missing firmware, local-data or bundle evidence for the separate HNA0A HAParent selection.",
  },
  "indoor-security-cameras-buying-guide": {
    originalHeadings: ["Start with a separately documented single C210", "Buy one useful view before a larger pack"],
    heading: "Buy one useful indoor view before a larger pack",
    body: "Choose one C210 when a permitted single-room view solves the task and suitable supplied power and 2.4 GHz Wi-Fi are available. Decide whether live viewing, a retained clip or simply a door-open event is needed; a contact sensor can avoid recording a private room when that is enough. Include supported recording media for the received hardware and any optional Tapo Care plan in the cost. Add more cameras only for useful missing views.",
  },
  "indoor-security-cameras-compatibility-and-fit-guide": {
    originalHeadings: ["Pass power, private view and exact C210 version", "Match power, hardware and the actual private view"],
    heading: "Match the single-camera version, power and private view",
    body: "Match one C210 B09Y8TLP25, not the C210P2 two-pack, and confirm the received hardware version and supplied adapter. Check supported indoor mounting, a useful permitted view and 2.4 GHz Wi-Fi before selecting recording media for that hardware. Keep cords outside sleep spaces and beyond children's reach. A successful app connection does not establish the recording mode, retention or useful image detail.",
  },
  "indoor-security-cameras-ownership-cost-and-maintenance": {
    originalHeadings: ["Price and maintain one C210 before expanding", "Price retention and maintain access"],
    heading: "Price retained footage and maintain access before expanding",
    body: "Count one C210, suitable power, separately purchased supported media and any optional renewing Tapo Care service. Card capacity and recording features depend on the received hardware; a cloud trial does not provide permanent free retention. Maintain genuine firmware and appropriate household sharing, and check actual playback periodically. Preserve important clips before formatting: an online camera can still have missing or overwritten recordings. Add another camera only for a genuinely missing view.",
  },
  "outdoor-security-cameras-buying-guide": {
    originalHeadings: ["One plug-in view instead of a battery four-pack", "Trade recharge visits for a safe constant-power route"],
    heading: "Trade recharge visits for a safe constant-power route",
    body: "Choose one White Tapo C120 B0CH45HPZT, UPC840030709944, only when its useful view has suitable supplied USB power and 2.4 GHz Wi-Fi. It is not a battery, PoE or cellular camera, and one camera does not replace four useful views. Keep the adapter dry and connections protected under their instructions; camera weather resistance does not qualify every power component. Decide the supported recording mode and storage before ordering or expanding the system.",
  },
  "outdoor-security-cameras-compatibility-and-fit-guide": {
    originalHeadings: ["Fit the C120 power connection and exact revision", "Match the received C120 version and every power component"],
    heading: "Match the received C120 version and every power component",
    body: "Confirm the single C120 B0CH45HPZT selection, supplied US adapter and cable, secure connector fit, permitted mount and dry adapter location. Follow the matching instructions for protecting the connection. Match recording features and genuine firmware to the received regional hardware; current v2 capacity or detection claims do not qualify older stock. Keep the intended view permitted and reachable for service. A weather rating on the camera does not identify its firmware branch or protect an unsuitable power connection.",
  },
  "outdoor-security-cameras-ownership-cost-and-maintenance": {
    originalHeadings: ["Maintain firmware and actually retrievable footage", "Maintain the exact firmware branch and usable recordings"],
    heading: "Maintain the exact firmware branch and usable recordings",
    body: "Record the received C120 hardware version and use its genuine regional support branch. The cited v1 advisory identifies 1.9.3 Build 260521 as a fix, while the reviewed US v1.26 branch listed 1.9.4 Build 260813; check the matching branch for subsequent updates. Include supported media and any chosen Tapo Care plan, keep the view and sharing permissions current, and verify actual retrieval. Preserve useful clips before formatting or deletion. A live view, notification, firmware update or local card does not guarantee retention or security in every failure.",
  },
  "outdoor-security-cameras-setup-and-daily-workflow": {
    originalHeadings: ["Accept power, firmware, recording and privacy separately", "Check power, recording and privacy separately"],
    heading: "Check power, firmware, recording and privacy separately",
    body: "Prepare one safely powered C120 with genuine model-matched guidance, supported 2.4 GHz Wi-Fi and current firmware for its regional hardware. Establish a permitted view and the chosen recording mode before adding cameras. Check an ordinary clip, timestamp, playback and permitted export, and agree microphone and sharing settings with the household. An alert does not prove useful footage was saved. Keep supplied power, recording and privacy checks separate rather than treating app connection as acceptance of all three.",
  },
  "smart-dimmer-switches-buying-guide": {
    originalHeadings: ["A separate paired-kit option: Tapo S515D KIT", "Match the lamps and both wall locations"],
    heading: "Match the lamps and both wall locations to one paired kit",
    body: "Choose one US S515D KIT for its documented two-location dimming circuit. Its main and satellite work together, with a qualified electrician checking neutral, boxes and the actual lamps and drivers. The US rating is 120 V / 60 Hz, up to 150 W TRIAC-dimmable LED or 300 W incandescent/halogen. Include installation and any necessary compatible lamps. The kit is not two independent dimmers or permission to reuse a traditional companion, and a dimming percentage does not guarantee useful low-end behavior for every driver.",
  },
  "smart-dimmer-switches-compatibility-and-fit-guide": {
    originalHeadings: ["Have the exact S515D US pair and circuit checked", "Have the supplied US pair and lamps assessed together"],
    heading: "Have the supplied US pair, boxes and lamps assessed together",
    body: "Have a qualified electrician match the different S515D main and satellite to their correct wall locations under the supplied current US instructions. Check actual conductors, required neutral, grounding, enclosure space and the permitted lamp/driver load together. A nominal box-depth figure is not a completed fit check, and dimensions from another model cannot resolve a tight box. No single-pole, ordinary companion or four-way installation is inferred.",
  },
  "smart-dimmer-switches-ownership-cost-and-maintenance": {
    originalHeadings: ["Maintain the paired controls and current feature scope", "Keep the working paired combination identifiable"],
    heading: "Keep the working paired combination identifiable",
    body: "Retain the exact S515D US revision, matching main and satellite, actual lamps and installation information for service. Replacement controls and drivers must fit that documented combination. Maintain genuine updates and household access, and investigate flicker, abnormal heat or other electrical concerns with a qualified professional. A dimming slider or successful app connection cannot make a nondimmable lamp suitable. Energy charts do not establish measured savings or identical features across Matter apps.",
  },
  "smart-dimmer-switches-setup-and-daily-workflow": {
    originalHeadings: ["Accept the two physical controls before app routines", "Check both wall controls before automation"],
    heading: "Check both wall controls before automation",
    body: "After qualified installation under the supplied current US S515D instructions, check ordinary on/off and useful supported dimming at both wall locations with the actual lamps. Then use the genuine Tapo route or a compatible Matter controller on 2.4 GHz Wi-Fi. Keep dependable physical lighting while configuring schedules, service or recovery, and use S515D's own adjustment guidance. App routines come after the paired wall controls meet the intended lighting task.",
  },
};

function mergeReviewedOpener(guide: Guide): Guide {
  const edit = openerEdits[guide.slug];
  if (!edit || guide.sections[0]?.heading !== edit.originalHeadings[0]
    || guide.sections[1]?.heading !== edit.originalHeadings[1]) return guide;
  return {
    ...guide,
    updatedAt: editedAt,
    sections: [{ heading: edit.heading, body: edit.body }, ...guide.sections.slice(2)],
  };
}

export function repairSmartHomeProduct(product: Product): Product {
  if (product.site !== "smarthome") return product;
  if (["govee-wifi-water-leak-detector-3-pack", "x-sense-sws0a41-water-leak-detector-kit"].includes(product.slug)) {
    return {
      ...product,
      updatedAt: editedAt,
      sources: product.sources?.map((source) => source.url === xSenseOldManual || source.url === xSenseManual
        ? {
            name: "X-Sense current SWS0A + SBS50 manufacturer instructions, V1.1",
            url: xSenseManual,
            note: "Manufacturer-linked F800004000135 V1.1, all 17 physical pages visually read December 1, 2026: English pages 1–31, controls, flat-placement, mute/reminder, battery and care diagrams. This identifies SWS0A sensors and SBS50 base behavior; it does not establish the selected retail pack count or the revision supplied to a buyer.",
          }
        : source.url === xSenseProductUrl
          ? {
              ...source,
              note: "December 1, 2026: the current page displays the SWS0A family with a three-pack selection. It supports separate sensor/base roles and excludes Home Assistant; it does not verify the four-sensor SWS0A41 Amazon package. That package retains its separately dated retail identity.",
            }
          : source),
    };
  }
  if (product.slug === "ultraloq-bolt-se-smart-lock") {
    return {
      ...product,
      updatedAt: editedAt,
      sources: product.sources?.map((source) => source.url === "https://ultraloq.com/products/bolt-se"
        ? { ...source, note: "Current Bolt SE FAQ describes Wi-Fi and Matter-over-Thread as selectable operating modes that do not run simultaneously. Match the supplied SE revision and chosen controller path; this is not evidence of two separate hardware variants." }
        : source),
    };
  }
  return product;
}

export function repairSmartHomeGuide(guide: Guide): Guide {
  if (guide.site !== "smarthome") return guide;
  const merged = mergeReviewedOpener(guide);
  if (guide.slug === "smart-blind-motor-hub-local-control-guide") {
    return {
      ...guide,
      updatedAt: editedAt,
      sections: guide.sections.map((section) => section.heading === "Preserve and check the manual route"
        ? {
            ...section,
            body: "SwitchBot documents manual wand rotation after installation. Follow the matching fit and calibration guidance, keep normal control reachable and check the intended manual route without forcing a binding mechanism. Solar charging depends on the selected bundle and placement; it does not establish a fixed charging interval or remove the need for service access.",
          }
        : section),
    };
  }
  if (guide.slug === "aqara-p2-vs-p1-door-window-sensor") {
    return {
      ...guide,
      updatedAt: editedAt,
      title: "Aqara P2 vs P1 Door Sensor: Protocol and Regional Fit",
      dek: "Separate the documented P2 Matter-over-Thread route from P1's exact model, regional hub support and unresolved US buying evidence.",
      quickAnswer: "P2 is the documented Matter-over-Thread option. Aqara also lists a distinct Door and Window Sensor P1 in its developer device list, but the former US product citation is unavailable and does not establish P1's current regional hub support or offer. Keep an existing supported setup; verify the exact P1 model and app region before comparing a new purchase.",
      sections: [
        { heading: "Keep P1, P2 and T1 identities separate", body: "Aqara's developer list names Door and Window Sensor P1 separately from P2, T1 and Motion Sensor P1. That establishes a distinct P1 product entry, not a current US retail package or complete installation guide. Check the actual device label and region. A seller's P1 title or a similar-looking housing cannot supply another model's specifications." },
        { heading: "Choose the supported P2 control path", body: "P2 uses Matter over Thread and does not pair as an ordinary Zigbee child because it carries the Aqara name. For an always-available home setup, identify the controller and Thread network required by the chosen ecosystem. Apple's supported Thread-enabled iPhone route can locally pair and manage compatible accessories without a home hub; that is a separate software/device-dependent case, not proof of remote access or unattended automation." },
        { heading: "Leave the P1 regional hub question open until matched", body: "The previous Aqara US P1 product link no longer provides the claimed product evidence. The developer list itself is not updated in real time and asks users to confirm specific support. For an existing P1, retain a working supported hub and app-region arrangement. For a new purchase, obtain matching manufacturer instructions and regional hub support instead of treating generic Aqara or Zigbee branding as compatibility approval." },
        { heading: "Check the actual opening and supplied instructions", body: "Match the exact model's mounting surface, permitted magnet alignment and gap, physical clearance and battery-access instructions. Do not transfer P2's measurements or battery specification to P1. An opening-state sensor does not establish that a door is locked or that a room is vacant." },
      ],
      sources: [
        ...(guide.sources ?? []).filter((source) => ![aqaraP1OldUrl, aqaraSdkUrl, appleMatterUrl].includes(source.url)),
        { name: "Aqara developer supported-device list: exact sensor identities", url: aqaraSdkUrl, note: "Door and Window Sensor P1 is listed as lumi.magnet.ac01, separately from P2 and T1. The list warns it is not real-time and specific feature support needs confirmation; it does not establish a current US offer or regional hub compatibility." },
        { name: "Apple: pairing and managing Matter accessories", url: appleMatterUrl, note: "Supported iOS and Thread-enabled iPhone local pairing/control has different scope from an always-home hub, remote access and household automations. Accessory firmware and exact device support still apply." },
      ],
    };
  }
  if (guide.slug === "smart-dehumidifiers-buying-guide") {
    return {
      ...guide,
      updatedAt: editedAt,
      sections: guide.sections.map((section) => section.heading === "Use certified capacity, not only square feet"
        ? {
            ...section,
            body: "Midea describes MAD20S1QWT as a 20-pint model. The current ENERGY STAR record 4512369, captured December 1, 2026, names MAD20S1QWT with 20.16 pints/day, a 1.7 L/kWh integrated energy factor and HFC-32 refrigerant for the US and Canada. It is certified, but not listed as Most Efficient. Match the supplied model and refrigerant label before applying that record to historical stock; the unavailable older record has a different market-availability date. A room-area headline still cannot account for cold air, open doors, water entry or poor circulation.",
          }
        : section),
      sources: [
        ...(guide.sources ?? []).filter((source) => ![oldEnergyStar, currentEnergyStar].includes(source.url)),
        { name: "ENERGY STAR current MAD20S1QWT record 4512369", url: currentEnergyStar, note: "Official one-page record read December 1, 2026: MAD20S1QWT, 20.16 pints/day, IEF 1.7 L/kWh, HFC-32, US/Canada, certified and not Most Efficient; market-availability date October 15, 2025. Match the supplied model/refrigerant. This is not a retail-stock, received-unit or ordinary Wi-Fi-feature verification." },
      ],
    };
  }
  return merged;
}

export function repairSmartHomeRoundup(roundup: Roundup): Roundup {
  // The reviewed Bolt SE comparison already distinguishes the operating modes.
  // Root applies shared reader-copy corrections independently.
  return roundup;
}
