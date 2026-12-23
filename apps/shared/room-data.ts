import type { Room } from "./studio-rooms";

type Scene = {
  zone: string;
  spots: [
    slug: string,
    x: number,
    y: number,
    label: string,
    name: string,
    fit: string,
  ][];
  resources: [section: string, question: string, path: string, hint: string][];
};
export const scenes: Record<Room, Scene> = {
  smarthome: {
    zone: "Entryway",
    spots: [
      [
        "aqara-smart-lock-u400",
        40.4,
        35.9,
        "Smart lock",
        "Aqara U400",
        "For hands-free entry. Check the deadbolt and your phone’s unlock support.",
      ],
      [
        "ring-battery-doorbell-plus-2nd-gen",
        49,
        29.5,
        "Doorbell",
        "Ring Battery Doorbell Plus",
        "Second generation. The removable battery is useful at an unwired door. Check the plan for recording history.",
      ],
      [
        "ecobee-smart-thermostat-premium",
        79.2,
        24.1,
        "Thermostat",
        "ecobee Premium",
        "Room-by-room comfort on a compatible system. Check HVAC compatibility and available power first.",
      ],
      [
        "aqara-hub-m3",
        83.9,
        62.3,
        "Home hub",
        "Aqara Hub M3",
        "For a home built around Aqara. Check which devices and controls your preferred platform can see.",
      ],
    ],
    resources: [
      [
        "Choose a smart plug",
        "Do you need energy readings?",
        "/guides/tapo-p125m-vs-p110m",
        "Decide whether you need to measure usage or simply schedule an outlet. Compare the P110M and P125M by model number.",
      ],
      [
        "Compare two locks",
        "Aqara U400 or U100?",
        "/best/aqara-u400-vs-u100",
        "Check the door measurements first, then compare how each household member would unlock it.",
      ],
      [
        "Check your setup",
        "Do you have the right Matter hub?",
        "/tools/matter-thread-compatibility-checker",
        "List the devices and controllers you already own. Check whether the new accessory also needs a Thread border router.",
      ],
    ],
  },
  network: {
    zone: "Living room",
    spots: [
      [
        "tp-link-deco-be63-wifi-7-mesh",
        55,
        59,
        "Mesh Wi-Fi",
        "Deco BE63",
        "For coverage across multiple rooms. Check the three-pack and the ports on each unit.",
      ],
      [
        "tp-link-tl-sg105-m2-2-5g-switch",
        70,
        73,
        "Switch",
        "TP-Link TL-SG105-M2",
        "Five 2.5G ports. Allow one for the uplink. Choose a different switch if your devices need PoE.",
      ],
      [
        "apc-be600m1-router-ups",
        90,
        59,
        "Backup power",
        "APC BE600M1",
        "Keep your modem and router powered. Check the combined load and the runtime you need.",
      ],
    ],
    resources: [
      [
        "Wiring tool",
        "Where does the switch go?",
        "/guides/deco-be63-ethernet-backhaul-setup",
        "Keeping your router? Start with who handles routing, then trace each cable from the main Deco to the switch.",
      ],
      [
        "Plan the room",
        "How many mesh units?",
        "/tools/mesh-node-and-backhaul-planner",
        "Mark the rooms with weak coverage and the ones with Ethernet. Plan a backhaul path before adding a node.",
      ],
      [
        "Check the path",
        "What limits your Ethernet speed?",
        "/compatibility/ethernet",
        "Compare the ports at both ends of each cable. A faster switch only helps the devices that share that path.",
      ],
    ],
  },
  homeoffice: {
    zone: "Study",
    spots: [
      [
        "huanuo-titanlift-heavy-duty-monitor-arm",
        81.5,
        40.4,
        "Monitor arm",
        "HUANUO TitanLift",
        "Free up desk space. Match your display’s weight, VESA holes and the edge of your desk.",
      ],
      [
        "hon-ignition-2-0-chair",
        46.7,
        51,
        "Desk chair",
        "HON Ignition 2.0",
        "For an adjustable seat. Confirm the arms, lumbar support and seat controls on the exact configuration.",
      ],
      [
        "plugable-tbt4-ud5-thunderbolt-dock",
        87,
        49.8,
        "Dock",
        "Plugable TBT4-UD5",
        "Connect the desk with one cable. Check how many external displays your laptop can actually drive.",
      ],
    ],
    resources: [
      [
        "Compatibility",
        "Will the arm fit your monitor?",
        "/compatibility/monitor-arms",
        "Weigh the display without its stand, check the mounting pattern and measure the clear space behind the desk.",
      ],
      [
        "Desk height",
        "Where should the desktop sit?",
        "/tools/desk-height-calculator",
        "Start with your chair and seated elbow position. Use the estimate to check a desk’s adjustment range.",
      ],
      [
        "Workspace",
        "What fits your computer?",
        "/compatibility",
        "Count your external displays and note the laptop’s exact model and ports before choosing a dock.",
      ],
    ],
  },
  baby: {
    zone: "Nursery",
    spots: [
      [
        "baby-jogger-city-tour-2-stroller",
        64,
        43,
        "Stroller",
        "Baby Jogger City Tour 2",
        "For compact travel. Check the folded dimensions and the exact model’s limits before choosing.",
      ],
      [
        "baby-tula-lite-carrier",
        69,
        75,
        "Carrier",
        "Baby Tula Lite",
        "Check the manufacturer’s fit and position requirements for your child before choosing a carrier.",
      ],
      [
        "boon-lawn-bottle-drying-rack",
        79,
        82,
        "Drying rack",
        "Boon LAWN",
        "For bottle parts after washing. Measure the space beside your sink first.",
      ],
    ],
    resources: [
      [
        "Travel",
        "Which stroller packs down small?",
        "/best/best-travel-strollers",
        "Compare the folded frame with the space in your trunk. For a flight, check the airline’s current size limits.",
      ],
      [
        "Bottle care",
        "Wash, sterilize or dry?",
        "/guides/bottle-washer-vs-sterilizer-vs-dryer-guide",
        "Identify which step takes the most time in your kitchen, then check which parts your bottles need you to wash by hand.",
      ],
      [
        "Daily routine",
        "How many diapers to plan for?",
        "/tools/diaper-usage-calculator",
        "Use your own daily count and pack size to estimate how long a box will last between shopping trips.",
      ],
    ],
  },
  pet: {
    zone: "Pet corner",
    spots: [
      [
        "petlibro-granary-automatic-cat-feeder",
        79.6,
        50,
        "Feeder",
        "PETLIBRO Granary",
        "For scheduled dry food. Check your kibble size against the feeder’s listed range.",
      ],
      [
        "catit-flower-cat-water-fountain",
        91,
        72,
        "Fountain",
        "Catit Flower Fountain",
        "For a steady flow of drinking water. Include filter replacements in the running cost.",
      ],
      [
        "petfusion-ultimate-dog-bed",
        55,
        61,
        "Bed",
        "PetFusion Ultimate",
        "Measure the inner sleeping surface and check the height of the entrance.",
      ],
    ],
    resources: [
      [
        "Two feeders",
        "Granary or One RFID?",
        "/best/petlibro-one-rfid-vs-granary-smart-feeder",
        "If one cat takes another’s food, compare how each feeder controls access as well as when it dispenses a meal.",
      ],
      [
        "Water station",
        "How do wireless pumps compare?",
        "/guides/wireless-pump-pet-fountains-buying-guide",
        "Check which parts lift out for cleaning, where the pump sits and how often you’ll need replacement filters.",
      ],
      [
        "Air quality",
        "What fits the room?",
        "/tools/pet-room-air-change-calculator",
        "Measure the floor area and ceiling height, then compare how much air each purifier can move through that room.",
      ],
    ],
  },
};
