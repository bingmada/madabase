import type { SearchEntry } from "../../shared/content-search";

// A task taxonomy sits above legacy categories; published canonicals keep their identity.
export const discoveryTopics = [
  { id: "displays", site: "homeoffice", label: "Docks & displays", pattern: /dock|displaylink|thunderbolt|usb.c.*hub|monitor hub|dual.monitor|ultrawide|(?:vertical|portrait|portable|office) monitors?|monitor.*calibrat|colorimeters?/i },
  { id: "mounts", site: "homeoffice", label: "Monitor arms & mounting", pattern: /monitor.arm|vesa|clamp|ergotron|monitor.mount/i },
  { id: "tiny", site: "homeoffice", label: "Tiny PC upgrades", pattern: /thinkcentre|m720q|m920q|m920x|tiny.*pc/i },
  { id: "seating", site: "homeoffice", label: "Chairs & posture", pattern: /chair|seat|lumbar|footrest|foot.rest/i },
  { id: "meetings", site: "homeoffice", label: "Calls, cameras & lighting", pattern: /webcam|document.camera|microphone|meeting|light|screenbar|video.call|headset|speakerphone|audio.interface/i },
  { id: "printing", site: "homeoffice", label: "Printing & scanning", pattern: /printer|scanner|scanning/i },
  { id: "desks", site: "homeoffice", label: "Desks & workspace", pattern: /desk|workspace|walking|keyboard|mouse|mice|trackball|cable/i },
  { id: "nas", site: "network", label: "Ethernet, NAS & switches", pattern: /\bpoe\b|power.over.ethernet|ethernet|nas|switch|gbe|wired|nic|usb.*adapter|bottleneck/i },
  { id: "mesh", site: "network", label: "Wi-Fi, routers & mesh", pattern: /wifi|wi.fi|mesh|router|deco|orbi|backhaul/i },
  { id: "backup", site: "network", label: "Network backup power", pattern: /ups|power|outage|battery/i },
  { id: "baby-carriers", site: "baby", label: "Baby carriers & wraps", pattern: /carrier|babywear|hip.?seat|wrap|sling|ergobaby|omni breeze|babybj[oö]rn.*(?:harmony|mini)|purehug/i },
  { id: "baby-strollers", site: "baby", label: "Strollers & travel systems", pattern: /stroller|pushchair|travel bag|travel.system|pramette/i },
  { id: "baby-car-seats", site: "baby", label: "Car seats", pattern: /car.?seat|vehicle restraint/i },
  { id: "baby-seating", site: "baby", label: "High chairs & nursery seats", pattern: /booster|high.?chair|feeding seat|dining|glider|rocker|bouncer/i },
  { id: "baby-bottle-cleaning", site: "baby", label: "Bottle washing & drying", pattern: /bottle.*wash|washer|steriliz|bottle.*dry|pump.part.*clean|bottle.*clean|deepclean.d8|kleanpal/i },
  { id: "baby-milk-prep", site: "baby", label: "Milk & bottle preparation", pattern: /bottle.*warm|milk|formula|breast.*pump|nursing|bottle/i },
  { id: "baby-food-prep", site: "baby", label: "Food prep & toddler feeding", pattern: /food|snack|straw.cup|utensil|feeding/i },
  { id: "baby-monitors", site: "baby", label: "Baby monitors", pattern: /monitor|infant optics|nanit|nursery camera/i },
  { id: "baby-sleep", site: "baby", label: "Sleep & sound", pattern: /sleep|sound|hatch|crib|bassinet/i },
  { id: "baby-nursery", site: "baby", label: "Nursery air & light", pattern: /humidifier|blackout|curtain|nursery.air/i },
  { id: "baby-daily-care", site: "baby", label: "Changing, bathing & childproofing", pattern: /diaper|pail|wipe|bath|thermometer|babyproof|childproof|furniture.anchor|gate|changing|potty/i },
  { id: "baby-play", site: "baby", label: "Play & toddler access", pattern: /play|gym|learning.tower|step.stool/i },
  { id: "pet-water", site: "pet", label: "Water & fountains", pattern: /fountain|hydration|water.bowl|water.bottle/i },
  { id: "pet-feeding", site: "pet", label: "Feeding & food access", pattern: /feed|food|portion|meal/i },
  { id: "pet-air", site: "pet", label: "Room air purifiers", pattern: /air.purif|hepa|room air|vital.200|neverchange|coway.*mighty|winix.5510/i },
  { id: "pet-litter", site: "pet", label: "Litter & odor", pattern: /litter|odor|odour|neakasa.m1|puramax/i },
  { id: "pet-travel", site: "pet", label: "Carriers & vehicle travel", pattern: /carrier|crate|kennel|backpack|airline|travel|vehicle|car.seat|ramp|stroller|bicycle|bike.trailer/i },
  { id: "pet-monitoring", site: "pet", label: "Cameras & trackers", pattern: /camera|tracker|gps|furbo|airtag/i },
  { id: "pet-access", site: "pet", label: "Pet doors & home access", pattern: /pet.door|pet.gate|dog.doorbell|pet.stairs/i },
  { id: "pet-comfort", site: "pet", label: "Beds, play & cat furniture", pattern: /bed|exercise|play|confinement|comfort|cat.tree|cat.*tower|scratching|window.perch|cat.wall|ball.launch/i },
  { id: "pet-cleaning", site: "pet", label: "Grooming, pet hair & cleaning", pattern: /hair|groom|brush|clean|vacuum|chomchom|nail.grind|pet.dryer|paw.wash|bath|towel/i },
  { id: "pet-outdoor", site: "pet", label: "Walks & outdoor gear", pattern: /leash|harness|life.jacket|cooling.vest|cooling.bandana|dog.boot|raincoat/i },
  { id: "pet-aquarium", site: "pet", label: "Aquarium & reptile equipment", pattern: /aquarium|reptile/i },
  { id: "smart-locks", site: "smarthome", label: "Door locks & access", pattern: /lock|deadbolt|keypad|door access|schlage.encode|aqara.u100|aqara.u400|ultraloq.bolt/i },
  { id: "smart-doorbells", site: "smarthome", label: "Video doorbells", pattern: /doorbell|eufy.e340|tapo.d210/i },
  { id: "smart-cameras", site: "smarthome", label: "Security cameras", pattern: /camera|video storage/i },
  { id: "smart-water", site: "smarthome", label: "Water leaks & shutoff", pattern: /leak|shutoff|shut.off|water.valve|valve.controller|water alarm|yolink.*bulldog|moen.flo/i },
  { id: "smart-climate", site: "smarthome", label: "Climate & air care", pattern: /thermostat|hvac|climate|temperature|room sensor|air.condition|heater|dehumid|humidifier|air.purif|air.quality|tower.fan|aroma.diffus|exhaust.fan/i },
  { id: "smart-sensors", site: "smarthome", label: "Sensors & alarms", pattern: /presence|motion|contact.sensor|door.and.window|occupancy|smoke|alarm|siren|glass.break|vibration|aqara.fp[23]00|aqara.fp2|\bfp2\b/i },
  { id: "smart-energy", site: "smarthome", label: "Energy monitoring & charging", pattern: /energy|power.strip|ev.charg|level.2.charg|propane/i },
  { id: "smart-plugs", site: "smarthome", label: "Plugs, switches & motor controls", pattern: /plug|outlet|blind|curtain|garage|relay/i },
  { id: "smart-lighting", site: "smarthome", label: "Lighting & switches", pattern: /light|bulb|dimmer|wall.switch/i },
  { id: "smart-garden", site: "smarthome", label: "Garden & outdoor controls", pattern: /irrigation|hose|faucet.timer|lawn.mow|pool.thermometer/i },
  { id: "smart-appliances", site: "smarthome", label: "Cleaning & kitchen appliances", pattern: /robot.vac|robot.mop|composter|food.waste|sous.vide|coffee|slow.cook|crock.pot/i },
  { id: "smart-platforms", site: "smarthome", label: "Hubs, speakers & compatibility", pattern: /hub|matter|thread|zigbee|z.wave|homekit|ecosystem|compatibility|automation|speaker|display|scene.button|ir.rf|remote|renter/i },
];
// Broad setup guides mention several tasks. Keep their primary route stable as
// editorial titles change instead of letting a secondary word choose the task.
const canonicalTaskOverrides: Record<string, string> = {
  "homeoffice:/guides/small-home-office-setup-guide": "desks",
};
export function entryTopic(entry: Pick<SearchEntry, "site" | "title" | "aliases" | "familySlug"> & Partial<Pick<SearchEntry, "href">>) {
  const path = entry.href?.replace(/^https?:\/\/[^/]+/, "").split(/[?#]/)[0];
  const canonicalTopic = path && canonicalTaskOverrides[`${entry.site}:${path}`];
  if (canonicalTopic) return canonicalTopic;
  const family = entry.familySlug?.replace(/-/g, " ");
  // A router or NAS can be the load in a UPS guide, rather than its main task.
  const primaryText = family ?? entry.title;
  if (entry.site === "network" && /\bups\b|uninterruptible|backup.?power|power.?backup|battery.?backup/i.test(primaryText)) return "backup";
  const familyTopic = family && discoveryTopics.find((topic) => topic.site === entry.site && topic.pattern.test(family));
  if (familyTopic) return familyTopic.id;
  // The canonical model slug can carry a product type omitted by a short title.
  const pathTopic = path && discoveryTopics.find(topic => topic.site === entry.site && topic.pattern.test(path.replace(/[-/]/g, " ")));
  if (pathTopic) return pathTopic.id;
  const text = `${entry.title} ${(entry.aliases ?? []).join(" ")}`;
  return discoveryTopics.find((topic) => topic.site === entry.site && topic.pattern.test(text))?.id ?? "other";
}
export function topicsForSite(site: string) { return discoveryTopics.filter((topic) => topic.site === site); }
