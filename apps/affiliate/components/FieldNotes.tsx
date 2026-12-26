import { FieldLab } from "../../shared/FieldLab";
import type { Room } from "../../shared/studio-rooms";

type Reference = [string, string];
type Story = {
  site: Room;
  paths: string[];
  title: string;
  lead: string;
  steps: [string, string][];
  more: Reference;
  refs: Reference[];
};
const sources: Record<string, Reference> = {
  switch: [
    "TP-Link · TL-SG105-M2",
    "https://www.tp-link.com/us/business-networking/unmanaged-switch/tl-sg105-m2/",
  ],
  speed: [
    "TP-Link · wired link speed",
    "https://www.tp-link.com/us/support/faq/2899/",
  ],
  deco: [
    "TP-Link · Ethernet backhaul",
    "https://www.tp-link.com/us/support/faq/1794/",
  ],
  gs: [
    "NETGEAR · GS908E manual, pp. 86–87",
    "https://www.downloads.netgear.com/files/GDC/GS908E/GS908E_UM_EN.pdf",
  ],
  apc: [
    "Schneider Electric · BE600M1",
    "https://www.se.com/us/en/product/BE600M1/apc-backups-600va-120v-1-usb-charging-port-7-nema-outlets-2-surge/",
  ],
  ring: [
    "Ring · Battery Doorbell Plus, 2nd Gen",
    "https://ring.com/products/battery-doorbell-plus-2nd-gen",
  ],
  lock: [
    "Aqara · U400 fit and supported features",
    "https://www.aqara.com/us/product/smart-lock-u400/",
  ],
  hub: ["Aqara · Hub M3", "https://us.aqara.com/products/hub-m3"],
  fp: [
    "Aqara · FP300",
    "https://www.aqara.com/en/product/presence-multi-sensor-fp300",
  ],
  plug: [
    "TP-Link US · P110M",
    "https://www.tp-link.com/us/home-networking/smart-plug/tapo-p110m/",
  ],
  plug2: [
    "TP-Link US · P125M",
    "https://www.tp-link.com/us/home-networking/smart-plug/tapo-p125m/",
  ],
  tilt: [
    "SwitchBot · Matter setup",
    "https://support.switch-bot.com/hc/en-us/articles/23626941453079-How-to-Set-up-Matter-V9-0",
  ],
  nest: [
    "Google · Nest system compatibility",
    "https://support.google.com/googlehome/answer/9246656?hl=en",
  ],
  eco: [
    "ecobee · system checker",
    "https://www.ecobee.com/en-us/compatibility/thermostat/",
  ],
  screen: [
    "OSHA · monitor position",
    "https://www.osha.gov/etools/computer-workstations/components/monitors",
  ],
  dock: [
    "Plugable · TBT4-UD5 display limits",
    "https://kb.plugable.com/en_US/docking-stations/how-many-external-displays-can-i-connect-to-the-tbt4-ud5",
  ],
  chair: [
    "HON · Ignition 2.0 adjustments",
    "https://www.hon.com/sites/hon.com/files/ignition-2-task-seating-functionality-guide.pdf",
  ],
  baby: [
    "Hatch · Baby button guide",
    "https://help.hatch.co/hc/en-us/articles/40619104259479-Hatch-Baby-Controls-Guide-Buttons-and-What-They-Do",
  ],
  rest: [
    "Hatch · Rest 2nd gen controls",
    "https://help.hatch.co/hc/en-us/articles/24148624125335-Controlling-your-Rest-2nd-gen-without-the-app",
  ],
  noise: [
    "AAP · noise and sleep machines",
    "https://www.healthychildren.org/English/safety-prevention/all-around/Pages/how-noise-affects-your-child.aspx",
  ],
  m70: [
    "Lenovo · M70q Gen 3",
    "https://psref.lenovo.com/Product/ThinkCentre/ThinkCentre_M70q_Gen_3",
  ],
  m90: [
    "Lenovo · M90q Gen 3",
    "https://psref.lenovo.com/Product/ThinkCentre/ThinkCentre_M90q_Gen_3",
  ],
  carrier: [
    "AAP · baby carriers",
    "https://www.healthychildren.org/English/safety-prevention/on-the-go/Pages/Baby-Carriers.aspx",
  ],
  omni: [
    "Ergobaby · Omni Breeze instructions",
    "https://cdn.shopify.com/s/files/1/0157/0150/8160/files/IM_OMNIBRZ_201021_ROW_V1.pdf?v=1630054302",
  ],
  air: [
    "BabyBjörn · One Air",
    "https://www.babybjorn.com/products/baby-carriers/baby-carrier-one-air/anthracite-3d-mesh/",
  ],
  tula: [
    "Baby Tula · Lite positions",
    "https://help.babytula.com/hc/en-us/articles/53063741297307-Which-positions-can-you-carry-babies-and-toddlers-in-the-Tula-Lite-Baby-Carrier",
  ],
  clean: [
    "CDC · clean and dry feeding items",
    "https://www.cdc.gov/hygiene/about/clean-sanitize-store-infant-feeding-items.html",
  ],
  cat: [
    "Catit · Flower Fountain support",
    "https://www.catit.com/help-advice/drinking-fountains/flower-fountain/",
  ],
  food: [
    "PETLIBRO · portion units by model",
    "https://petlibro.com/pages/how-much-is-in-one-feeding-portion-plaf001-002-101-102-plaf003-004-plaf005-006-103-203-plaf008-plaf107-plaf108-plaf301",
  ],
  epa: [
    "EPA · air cleaners in the home",
    "https://www.epa.gov/indoor-air-quality-iaq/guide-air-cleaners-home",
  ],
};
const stories: Story[] = [];
function story(
  site: Room,
  pages: string,
  title: string,
  lead: string,
  steps: Story["steps"],
  more: Reference,
  refs = "",
) {
  const paths = pages.split(" ").map((page) => "/" + page);
  stories.push({
    site,
    paths,
    title,
    lead,
    steps,
    more,
    refs: refs ? refs.split(" ").map((key) => sources[key]) : [],
  });
}

story(
  "network",
  "categories/wifi reviews/tp-link-deco-be63-wifi-7-mesh guides/wifi-7-mesh-budget-midrange-premium-guide",
  "The bedroom has full bars and slow calls",
  "A phone can have a strong connection to a nearby mesh node while that node struggles to reach the router. Test the two hops separately before buying another node.",
  [
    [
      "Check the source",
      "Use the same laptop and call near the main unit, then at the bedroom desk. Pause other transfers. If both calls break up, a bedroom satellite is a poor first purchase.",
    ],
    [
      "Move one node",
      "Try the landing with a clearer path back to the main unit. Reconnect the laptop and confirm which node serves it. If calls improve, keep the new position.",
    ],
    [
      "Try a cable",
      "If a temporary wired backhaul fixes the problem, price that run. In Deco router mode, connect behind the main Deco. In AP mode the upstream router can serve both units.",
    ],
  ],
  ["Plan the Deco ports", "/guides/deco-be63-ethernet-backhaul-setup"],
  "deco",
);

story(
  "network",
  "categories/wired guides/ethernet-stuck-at-100-mbps-guide reviews/monoprice-slimrun-cat6a-ethernet-patch-cable",
  "A laptop gets 94 Mbps on a gigabit plan",
  "94 Mbps is a clue. Look at the negotiated rate on the wired adapter first. A speed test also measures the route beyond the house.",
  [
    [
      "100 Mbps at the desk",
      "Keep the same computer and router port. Bypass the wall run and dock with a known-good short cable and a gigabit-capable adapter. Record the new link rate.",
    ],
    [
      "1 Gbps on the short path",
      "Restore one segment at a time. If both loose patch leads pass separately but adding the wall run drops the rate, have the jacks and in-wall cable checked together.",
    ],
    [
      "1 Gbps throughout",
      "Hold off on buying cable. Compare a local file transfer with another capable wired machine, then check internet performance. A slow remote server can mask a healthy LAN.",
    ],
  ],
  ["Trace each link", "/compatibility/ethernet"],
  "speed",
);

story(
  "network",
  "guides/netgear-gs908e-review",
  "How to check a suspect GS908E cable",
  "The E matters here. This example uses the GS908E management interface. First note which port goes to the router and which one serves the problem device.",
  [
    [
      "Keep a working connection",
      "Use a different management path from the port you plan to test. Schedule a break in use. NETGEAR says selected ports briefly stop carrying traffic during the test.",
    ],
    [
      "Run one test",
      "Open Monitoring → Cable Test in the switch interface. Select the suspect port and choose Next. Write down the result, then repeat with a known-good patch lead on that same port.",
    ],
    [
      "Interpret the result",
      "A fault that follows a cable makes that cable the first replacement. A pass does not measure throughput. Eight gigabit ports leave seven for devices after one uplink, even with both USB sockets empty.",
    ],
  ],
  ["Diagnose a 100 Mbps link", "/guides/ethernet-stuck-at-100-mbps-guide"],
  "gs",
);

story(
  "network",
  "categories/backup reviews/apc-be600m1-router-ups guides/router-ups-runtime-guide",
  "The router stays on. Why does the call still drop?",
  "Trace the connection from the wall to the desk. In a fiber home, an ONT in the garage can lose power while a living-room router stays lit.",
  [
    [
      "Draw the power map",
      "Example loads of 8 W for the ONT, 13 W for the router and 6 W for a switch add up to 27 W. Substitute measurements for your devices and add any required access point.",
    ],
    [
      "Count backed outlets",
      "On the BE600M1, five of seven outlets have battery backup. The two surge-only positions cannot sustain the link. Check whether bulky adapters physically fit, including at a remote ONT.",
    ],
    [
      "Set a realistic target",
      "Use the manufacturer’s runtime curve at the combined load. The VA label alone gives no minute count. A local UPS cannot keep an upstream provider online.",
    ],
  ],
  [
    "Plan an independent fallback",
    "/guides/home-network-smart-home-outage-plan",
  ],
  "apc",
);

story(
  "network",
  "reviews/tp-link-tl-sg105-m2-2-5g-switch guides/2-5g-vs-10g-switch-for-home-nas-guide",
  "Keep a gigabit router for a faster NAS copy?",
  "A desktop and NAS on the same subnet can exchange traffic through a single 2.5G switch without sending the file through the router.",
  [
    [
      "Map the sockets",
      "One router uplink, one NAS and one desktop occupy three of the TL-SG105-M2’s five sockets. Two remain for another client or access point.",
    ],
    [
      "Check both ends",
      "Verify 2.5 Gbps negotiation on the NAS and desktop. A gigabit USB adapter still caps that endpoint. Inter-VLAN traffic may need a router and follows a different path.",
    ],
    [
      "Set a ceiling",
      "2.5 gigabits per second divided by eight gives 312.5 MB/s before overhead. Slow storage, encryption or small files can keep a copy well below it.",
    ],
  ],
  ["Count sockets in your layout", "/#workbench"],
  "switch",
);

story(
  "smarthome",
  "categories/access reviews/aqara-smart-lock-u400 best/aqara-u400-vs-u100",
  "Two people, one lock, different phones",
  "A successful hands-free demo with the owner’s phone answers only one of the questions at a shared front door.",
  [
    [
      "Start with the door",
      "Check the existing bolt with the door open and closed. If you must lift the handle to turn the bolt, address alignment before choosing a motorized replacement. Compare the template to the door and backset.",
    ],
    [
      "Write two entry plans",
      "For each resident, list the exact phone or watch, platform and preferred entry method. Check U400 hands-free support separately from tapping a credential or entering a code.",
    ],
    [
      "Rehearse the exception",
      "Decide how each person would get in with a dead phone and which independent entry method works during a network outage. Confirm that method before relying on it.",
    ],
  ],
  ["Check the door and hub", "/guides/smart-lock-door-fit-hub-compatibility"],
  "lock",
);

story(
  "smarthome",
  "categories/automation reviews/aqara-presence-multi-sensor-fp300 best/aqara-fp300-vs-fp2",
  "Will the light stay on while you read?",
  "A walk through the room proves arrival. Before mounting an FP300 permanently, use the chair where someone sits still and a hallway that should stay outside the detection area.",
  [
    [
      "Log three moments",
      "Start with a notification instead of switching the lights. Record arrival time, whether presence persists while you read, and how long it takes to clear after you leave.",
    ],
    [
      "Check the boundary",
      "With the room empty, walk past the open doorway. If that registers, change the angle and repeat the same sequence before changing a second setting.",
    ],
    [
      "Check the receiving app",
      "Look for the exact presence event and the controls you need on your chosen Thread or Zigbee setup. If the device sees you but the app lacks the trigger, another sensor in the same spot may change nothing.",
    ],
  ],
  ["Review the controller path", "/tools/matter-thread-compatibility-checker"],
  "fp",
);

story(
  "smarthome",
  "categories/cameras reviews/ring-battery-doorbell-plus-2nd-gen best/ring-battery-doorbell-plus-2nd-gen-vs-tapo-d210",
  "A delivery came at noon. You check at six.",
  "A notification tells you something happened. The buying question is whether you can still retrieve the clip six hours later.",
  [
    [
      "Define the evidence",
      "Check how early the clip starts, whether it shows the doorstep and whether a second household member can find and export it. Test from the account that will actually use it.",
    ],
    [
      "Price the full kit",
      "For Ring, separate the doorbell or Chime bundle from paid recording. For a local-storage option include any required card or base, and locate where the footage lives.",
    ],
    [
      "After the trial",
      "Verify the paid features still needed and the retention window. If you only answer live calls, review the plan-free functions before committing to a recurring bill.",
    ],
  ],
  ["Calculate the cost of history", "/#workbench"],
  "ring",
);

story(
  "smarthome",
  "categories/climate reviews/ecobee-smart-thermostat-premium reviews/google-nest-learning-thermostat-4th-gen best/ecobee-premium-vs-nest-learning-thermostat-4th-gen",
  "A cold office and a warm hallway",
  "A room sensor can change the temperature the thermostat uses. A single HVAC zone still serves the rooms together. A longer heating cycle can warm the already comfortable hallway too.",
  [
    [
      "Keep a simple log",
      "Compare both rooms before, during and after a normal heating cycle with doors in their usual positions. Note sun exposure, occupied hours and which room drives the current schedule.",
    ],
    [
      "Choose the right fix",
      "If the office barely changes while the hallway warms, ask about airflow or zoning first. If both rooms respond together but the hallway ends the call too soon, investigate sensor participation.",
    ],
    [
      "Verify the system",
      "Run the exact system through each manufacturer’s checker. If terminal labels or equipment type are unclear, have an HVAC professional identify them. A wire color cannot settle compatibility.",
    ],
  ],
  [
    "Compare ecobee and Nest",
    "/best/ecobee-premium-vs-nest-learning-thermostat-4th-gen",
  ],
  "nest eco",
);

story(
  "smarthome",
  "reviews/switchbot-blind-tilt",
  "Blind Tilt moves in SwitchBot but is missing from Apple Home",
  "A Bluetooth command from your phone and a Matter command through a bridge use different paths. Start with one blind.",
  [
    [
      "Check the mechanism",
      "The motor rotates a compatible tilt wand. If you need to raise the entire blind or move a roller shade, stop here.",
    ],
    [
      "Check the bridge",
      "For Hub Mini Matter Enabled, pair the hub to the platform first. In the SwitchBot app open that hub’s Matter configuration and add Blind Tilt as a sub-device. Check the exact hub model before assuming it can bridge.",
    ],
    [
      "Check direction",
      "From the destination app, try opening and closing once with the blind in view. Verify the actual slat angle and close direction before copying a sunrise schedule to every room.",
    ],
  ],
  [
    "Identify your controller",
    "/guides/matter-controller-vs-thread-border-router",
  ],
  "tilt",
);

story(
  "smarthome",
  "reviews/aqara-hub-m3 guides/aqara-hub-m3-matter-thread-setup guides/aqara-hub-m3-home-assistant-matter-guide",
  "Does the second app see the event you need?",
  "Write the automation as a sentence first. For example, opening a cupboard after dark turns on one light for two minutes.",
  [
    [
      "Source",
      "Confirm that opening and closing the sensor changes its state inside Aqara Home. A device name by itself proves little.",
    ],
    [
      "Destination",
      "In the receiving platform, look for the open and closed states as triggers. An exposed battery reading or a hub tile cannot start this rule.",
    ],
    [
      "Decision",
      "Test the light manually, then test the rule. If the trigger is missing, keep that automation on the platform where it works until the exact integration documents support.",
    ],
  ],
  [
    "Check features by platform",
    "/guides/matter-apple-google-home-assistant-feature-checklist",
  ],
  "hub",
);

story(
  "smarthome",
  "reviews/tapo-p110m-energy-monitoring-smart-plug reviews/tapo-p125m-matter-smart-plug guides/tapo-p110m-home-assistant-energy-monitoring",
  "A lamp schedule or an electricity bill?",
  "An on/off schedule needs only a switch. To compare consumption, look for a measured total over a stated period. The US P110M documents energy monitoring. For the US P125M, plan around switching.",
  [
    [
      "Read the unit",
      "A 10 W lamp running five hours each day for 30 days uses 1,500 Wh, or 1.5 kWh. An instantaneous reading alone will not tell you how long it ran.",
    ],
    [
      "Apply your rate",
      "At an illustrative $0.20 per kWh that is $0.30 for the month. A meter can be useful for diagnosis even when a small lighting saving would take years to repay a new plug.",
    ],
    [
      "Choose the app",
      "Check for accumulated kWh in the app you intend to use. A Matter on/off tile alone does not establish energy reporting. Verify the exact load is permitted before connecting it.",
    ],
  ],
  ["Compare both US plugs", "/guides/tapo-p125m-vs-p110m"],
  "plug plug2",
);
story(
  "homeoffice",
  "categories/desks reviews/plugable-tbt4-ud5-thunderbolt-dock best/best-dual-monitor-docks-mac-windows compatibility/docks",
  "Two HDMI sockets, one external desktop",
  "A base M1 or M2 MacBook can drive one native external display through the TBT4-UD5. A second HDMI lead cannot add a video stream the host lacks.",
  [
    [
      "Identify the laptop",
      "Copy the full chip and computer name from About This Mac. M1, M1 Pro and M1 Max need separate checks. For a PC, note the exact host port and display specifications.",
    ],
    [
      "Name the goal",
      "Write down two independent workspaces with each resolution and refresh rate. Mirroring one picture on two panels does not meet that requirement.",
    ],
    [
      "Choose the compromise",
      "If the laptop supports one stream, consider its built-in screen plus one monitor. Before choosing a software display adapter, check install permissions and your protected video workflow.",
    ],
  ],
  [
    "Compare native and software displays",
    "/best/displaylink-vs-thunderbolt-dock-dual-monitors",
  ],
  "dock",
);

story(
  "homeoffice",
  "categories/ergonomics reviews/huanuo-titanlift-heavy-duty-monitor-arm guides/monitor-arm-clamp-reinforcement-guide compatibility/monitor-arms",
  "The clamp fits the thickness but misses the desk",
  "Imagine a desk with a steel apron starting 1.5 inches behind the edge and a clamp that needs 2 inches of unobstructed contact. A thickness check alone would miss the half-inch conflict.",
  [
    [
      "Trace both sides",
      "Make a paper template of the upper base and lower pad from the exact mount drawing. Place them at the same centerline above and below the desk.",
    ],
    [
      "Try the whole movement",
      "Mark the arm’s rear sweep and cable exit. Check the wall, monitor corners and the nearby desk frame through the intended travel before mounting anything.",
    ],
    [
      "Know when to stop",
      "A plate adds thickness and occupies space. It cannot authorize a hollow or glass top. Use only mounting methods and surfaces approved by both manufacturers.",
    ],
  ],
  [
    "Match the monitor to an arm",
    "/guides/monitor-arm-compatibility-checklist",
  ],
);

story(
  "homeoffice",
  "categories/meetings guides/key-light-for-glasses-glare-placement best/logitech-litra-glow-vs-elgato-key-light-neo reviews/elgato-key-light-neo reviews/logitech-litra-glow",
  "A five-minute glasses glare test",
  "Open the preview in the app you actually use. Leave the webcam, chair and screen brightness fixed. Compare three still frames with glasses on.",
  [
    [
      "Frame A · baseline",
      "Switch off the extra lamp. Open a white document, then a dark one. If a rectangle in your lenses changes with the document, the screen is contributing to the reflection.",
    ],
    [
      "Frame B · angle",
      "Restore the document and add one diffuse light just off the webcam axis. Move it sideways, then higher. Watch the reflection as you turn to the second monitor.",
    ],
    [
      "Frame C · normal work",
      "Share a bright slide and look down at notes. If the only clean angle is off the monitor, favor a mount that reaches that spot. If a window adjustment solved it, save the purchase.",
    ],
  ],
  [
    "Compare small-room lighting",
    "/best/best-home-office-lighting-for-video-calls-in-small-rooms",
  ],
);

story(
  "homeoffice",
  "reviews/hon-ignition-2-0-chair guides/standing-desk-height-chart-guide best/best-ergonomic-chairs-under-500",
  "The chair fits until you slide under the desk",
  "Test the chair and desk as one purchase. Start with feet supported and shoulders relaxed. Keep your keyboard in its real position.",
  [
    [
      "Measure the collision",
      "Suppose the armrest top is 27 inches from the floor and the drawer underside is at 26. You need more than an inch of downward adjustment to slide under with clearance.",
    ],
    [
      "Try the task",
      "Type a paragraph, reach for the mouse, then lean back and return. Record where you lose support or bump the desk. Check the adjustment controls on the exact chair variant.",
    ],
    [
      "Recheck the screen",
      "Moving the chair changes eye height. Set the display so the top line is at or below eye level for a typical setup. If lowering the chair forces a reach, revisit the work surface.",
    ],
  ],
  ["Find a desk-height starting point", "/tools/desk-height-calculator"],
  "chair screen",
);

story(
  "homeoffice",
  "compatibility/mini-pcs",
  "Two Gen 3 Tiny PCs, two different memory carts",
  "A seller says “ThinkCentre Tiny Gen 3” and offers a 16 GB kit. Keep the cart empty until you can distinguish the M70q from the M90q.",
  [
    [
      "Read the identification label",
      "Record the exact model and machine type privately. Search the matching Lenovo specification and parts list. A photo of the front panel is insufficient.",
    ],
    [
      "Choose the memory family",
      "M70q Gen 3 uses DDR4 SO-DIMMs. M90q Gen 3 uses DDR5 SO-DIMMs. Match the supported capacity and speed for your machine, then check how many slots are occupied.",
    ],
    [
      "Make the second decision",
      "With two occupied slots, an extra stick alone is not an upgrade. For a storage change, inventory the installed drive and required mounting parts separately.",
    ],
  ],
  ["Compare your installed configuration", "#compatibility-checker"],
  "m70 m90",
);

story(
  "baby",
  "categories/sleep reviews/hatch-rest-sound-machine guides/nursery-sound-machine-night-light-guide",
  "How to use a Hatch sound machine without your phone",
  "Check the model in the app first. These controls differ between Rest 2nd gen and Hatch Baby. The shopping link on our Hatch review is for Hatch Baby.",
  [
    [
      "Rest 2nd gen · metal ring",
      "Tap the top ring to start the first favorite. Tap again to cycle through saved combinations. Hold the ring for about three seconds to turn it off. If taps do nothing, check Child Lock in the app.",
    ],
    [
      "Hatch Baby · big button",
      "Press the big button to start a favorite, press again to advance, and hold it to stop. Turn the dial to adjust volume. Use the separate nightlight button for light alone.",
    ],
    [
      "Before bedtime",
      "Try the controls in daylight. The American Academy of Pediatrics advises placing a sound machine as far from the baby’s head as possible and limiting the duration. Keep volume low. A dial percentage cannot establish sound exposure.",
    ],
  ],
  [
    "Check monitor privacy and subscriptions",
    "/guides/baby-monitor-subscription-and-privacy-checklist",
  ],
  "rest baby noise",
);

story(
  "baby",
  "categories/travel reviews/ergobaby-omni-breeze-carrier guides/baby-carrier-hot-weather-and-caregiver-fit-guide",
  "One Air or Omni Breeze for a warm commute?",
  "Both use mesh. The fabric name cannot tell you which will feel cooler on your route. First rule out any position or configuration the exact manual does not permit for your child.",
  [
    [
      "Separate the models",
      "Use the One Air instructions for One Air, not Harmony. Match the actual Omni Breeze variant to its manual. Compare weight, height, developmental requirements and the chosen position together.",
    ],
    [
      "Compare the adult fit",
      "Have each wearer try the controls with the empty carrier. Check where straps overlap a backpack, whether the waistband bunches and whether the wearer can see the adjustment marks.",
    ],
    [
      "Make a heat plan",
      "For a permitted fit, keep the baby’s face visible, nose and mouth clear and chin off the chest. Watch for overheating. Stop if position or temperature is a concern. There is no head-to-head cooling result here.",
    ],
  ],
  [
    "Check Omni Breeze positions",
    "/guides/ergobaby-omni-breeze-positions-by-age",
  ],
  "carrier air omni",
);

story(
  "baby",
  "reviews/babybjorn-carrier-harmony reviews/baby-tula-lite-carrier guides/babybjorn-harmony-newborn-fit-checklist",
  "The handoff between two caregivers",
  "A carrier adjusted for the first wearer may sit very differently on a second body. A compact spare is only useful if both adults can set up the approved position independently.",
  [
    [
      "Identify the carrier",
      "Read the sewn-in name. Harmony and Tula Lite have different entry limits and adjustment systems. Do not transfer a newborn setting to Lite.",
    ],
    [
      "Practice unloaded",
      "Each adult should identify the required settings and rehearse the fasteners with the carrier empty. Record which straps need resetting. Remove the child for the changeover.",
    ],
    [
      "Check again every time",
      "Use the exact manual with the child’s current measurements and development. Keep the face visible and the airway clear, with chin away from chest. Stop and get fitting help if the position cannot be maintained.",
    ],
  ],
  [
    "Compare carrying positions",
    "/best/best-baby-carriers-by-age-and-position",
  ],
  "carrier tula",
);

story(
  "baby",
  "categories/feeding reviews/boon-lawn-bottle-drying-rack guides/baby-bottle-drying-rack-storage-workflow-guide guides/baby-bottle-drying-racks-buying-guide",
  "Four bottles can take sixteen drying spaces",
  "Count loose pieces in the busiest batch. Four bottles with a collar, nipple and cap apiece become sixteen separate pieces. A second overlapping batch can take that to 32.",
  [
    [
      "Lay out a dry run",
      "Use clean, dry parts to map the counter footprint. Allow space for air circulation, pump parts and a separate clean assembly area. Count small valves as well as bottles.",
    ],
    [
      "Decide what is missing",
      "If clean parts pile up while the previous batch dries, more wash capacity alone will not solve the queue. Check whether a second drying area fits before adding another appliance.",
    ],
    [
      "Finish the clean cycle",
      "CDC advises thorough air drying before storage. Avoid rubbing items dry with a dish towel. Clean the drying area and any rack as directed, including the tray beneath.",
    ],
  ],
  [
    "Compare washing, sanitizing and drying",
    "/guides/bottle-washer-vs-sterilizer-vs-dryer-guide",
  ],
  "clean",
);

story(
  "baby",
  "categories/gear reviews/ubbi-steel-diaper-pail guides/diaper-pail-replacement-bag-annual-cost-guide",
  "What would a cheaper refill actually save?",
  "Use the number of changes in your own week. The number of diapers on a box may be based on a different size or compression than you use.",
  [
    [
      "Count real bags",
      "Two changes per week mean 104 liners per year. A 20-count pack requires six packs if you start with none. You will carry sixteen unused liners into next year.",
    ],
    [
      "Separate use from spending",
      "At a hypothetical $8 per pack, that is $48 paid this year and $41.60 worth of liners consumed. A $3 difference per pack changes first-year spending by $18.",
    ],
    [
      "Check the exit route",
      "Trace the full bag from the bin to the outside can. If the problem is lifting a heavy bag through a tight opening, a lower refill price will not fix it.",
    ],
  ],
  ["Plan for changing diaper use", "/tools/diaper-usage-calculator"],
);

story(
  "baby",
  "reviews/baby-jogger-city-tour-2-stroller guides/travel-stroller-for-small-car-guide best/best-travel-strollers",
  "The stroller fits, but the groceries do not",
  "Cargo volume hides the shape of the opening. A folded stroller that spans the entire hatch may block access to everything underneath it.",
  [
    [
      "Recreate the fold",
      "Use the folded dimensions for your actual configuration, including protruding wheels. Make a cardboard box that size and mark the side you would normally grab.",
    ],
    [
      "Load in both orders",
      "Try the stroller first, then a grocery bag. Reverse the order. Can you remove the stroller at the curb without unloading the rest of the trunk?",
    ],
    [
      "Leave room to lift",
      "Try the turn through the narrowest part of the opening with normal seats in place. If the only workable fit requires removing a wheel, decide whether you will actually do that on every errand.",
    ],
  ],
  ["Enter your trunk measurements", "/#workbench"],
);

story(
  "pet",
  "categories/feeding reviews/petlibro-granary-automatic-cat-feeder best/best-automatic-cat-feeders guides/automatic-feeder-buying-guide",
  "The schedule ran. Did the right cat eat?",
  "A feeder log, a full bowl and a meal eaten by the intended animal are three different observations. Follow one scheduled event all the way through.",
  [
    [
      "Measure the drop",
      "With pets away, zero the scale with the empty bowl and run a saved setting three times into an emptied bowl. Record each weight. The same volume of a different kibble may weigh more.",
    ],
    [
      "Watch the handoff",
      "Supervise normal meals and note who arrives first, who backs away and whether food remains. Scheduling another drop cannot resolve one cat guarding both bowls.",
    ],
    [
      "Choose the fix",
      "For erratic output, check food compatibility and the chute. For food stealing, test separate supervised feeding locations before paying for individual access control. Arrange a person to check missed meals.",
    ],
  ],
  ["Compare three measured drops", "/#workbench"],
  "food",
);

story(
  "pet",
  "categories/comfort reviews/petfusion-ultimate-dog-bed guides/dog-bed-for-small-apartment-guide best/best-dog-beds-and-comfort-upgrades",
  "A 36-inch bed can have 28 inches inside",
  "A four-inch bolster at each end leaves 28 inches of flat length on a 36-inch bed. These are example measurements. Check the exact variant’s inside dimensions.",
  [
    [
      "Trace the dog",
      "Mark the space your dog occupies when stretched out in a favorite resting spot. Repeat when curled up. Compare the longer footprint with the clear cushion.",
    ],
    [
      "Trace the room",
      "Mark the outer dimensions separately. Walk past the bed, open nearby doors and check that the dog has an unobstructed approach to the entry side.",
    ],
    [
      "Try laundry day",
      "Check what actually fits in your washer. A removable cover may leave a foam insert or bolster with different care instructions. Budget space for drying and a spare resting spot.",
    ],
  ],
  ["See the PetFusion size checks", "/reviews/petfusion-ultimate-dog-bed"],
);

story(
  "pet",
  "categories/home-care guides/air-purifier-placement-near-litter-box guides/air-purifier-pet-hair-dander-odor-guide guides/apartment-litter-odor-control-guide",
  "What a purifier can do in a litter room",
  "A 10 × 12 ft room with an 8 ft ceiling contains 960 cubic feet of air. A particle CADR of 80 cubic feet per minute would supply five equivalent clean-air changes per hour in an ideal mixed room.",
  [
    [
      "Match the problem",
      "Hair on upholstery needs physical removal. Clean the source of litter odor first. Particle CADR describes particle removal and cannot predict how long an odor filter will last.",
    ],
    [
      "Show the arithmetic",
      "Multiply CADR by 60 and divide by room volume. Here 80 × 60 ÷ 960 = 5. With an open door to an equal room, doubling the volume halves the estimate under the same assumptions.",
    ],
    [
      "Check the usable setting",
      "Use the speed you will tolerate and leave the intake and discharge clear per the manual. If only maximum CADR is listed, quiet-mode performance remains unknown.",
    ],
  ],
  ["Run your room dimensions", "/tools/pet-room-air-change-calculator"],
  "epa",
);

story(
  "pet",
  "reviews/catit-flower-cat-water-fountain guides/cat-fountain-filter-replacement-guide guides/cat-water-fountain-buying-guide",
  "The stream weakened after a filter change",
  "Start with a separate clean water bowl so the pet can drink while you troubleshoot. Identify the exact fountain and filter before opening a second pack.",
  [
    [
      "Reconstruct the change",
      "Check the water level, filter preparation and seating against the manual. Record whether the change began with a refill, cleaning or a new cartridge.",
    ],
    [
      "Check the water path",
      "Disconnect power before handling the pump. Follow the model’s instructions for cleaning accessible parts and reassembly. Never run a pump dry or use damaged electrical parts.",
    ],
    [
      "Spend on the right part",
      "If normal flow returns after reseating, keep the pump. A persistent problem warrants manufacturer support before buying a motor. Match filter shape and part number independently.",
    ],
  ],
  [
    "Compare fountain designs",
    "/guides/wireless-pump-pet-fountains-buying-guide",
  ],
  "cat",
);

const labs: Partial<Record<Room, string[]>> = {
  network: [
    "/guides/2-5gbe-switch-port-budget-for-nas-mesh",
    "/guides/home-ethernet-switch-guide",
  ],
  smarthome: [
    "/guides/video-doorbell-battery-storage-subscription-guide",
    "/best/eufy-e340-vs-ring-battery-doorbell-plus",
  ],
  homeoffice: [
    "/guides/48-vs-55-inch-desk-guide",
    "/guides/monitor-arm-for-small-desk-guide",
  ],
  baby: ["/guides/travel-stroller-folded-size-checklist"],
  pet: ["/guides/automatic-feeder-portion-size-guide"],
};

export function FieldNotes({ site, path }: { site: string; path: string }) {
  const item = stories.find(
    (entry) => entry.site === site && entry.paths.includes(path),
  );
  if (!item)
    return labs[site as Room]?.includes(path) ? <FieldLab site={site} currentPath={path} /> : null;
  const [label, url] = item.more;
  const onward =
    url === path ? null : (
      <a className="mb-next" href={url}>
        {label} →
      </a>
    );
  return (
    <section
      className="mb-story not-prose"
      data-field-note=""
      aria-labelledby="example-title"
    >
      <div className="mb-intro">
        <span className="mb-tag">Worked example · Dec 26, 2026</span>
        <h2 id="example-title">{item.title}</h2>
        <p>{item.lead}</p>
      </div>
      <ol>
        {item.steps.map(([name, body], i) => (
          <li key={name}>
            <span aria-hidden="true">0{i + 1}</span>
            <div>
              <h3>{name}</h3>
              <p>{body}</p>
            </div>
          </li>
        ))}
      </ol>
      {item.refs.length || onward ? (
        <div className="mb-foot">
          {onward}
          {item.refs.length ? (
            <div className="mb-refs">
              References{" "}
              {item.refs.map(([text, href]) => (
                <a key={href} href={href}>
                  {text}
                </a>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
