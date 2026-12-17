import { siteGuides, siteProducts } from "./content";
import { guideShoppingChoices } from "./guide-shopping-choices";
import { meshShoppingFacts } from "./mesh-shopping";
import { editorialImageAlt, editorialImageForDisplay } from "./editorial-image";
import type { Product, SiteKey } from "./types";
import type { ShoppingChoice } from "../../shared/shopping";

// Tasks classify the documented product type, never compatibility or safety.
function taskFor(product: Product): [string, string] {
  const slug = product.slug;
  if (product.site === "homeoffice") {
    if (/monitor-arm/.test(slug)) return ["monitor-arm", "Mount a monitor"];
    if (/dock/.test(slug)) return ["dock", "Connect a laptop and displays"];
    if (/standing-desk/.test(slug)) return ["desk", "Choose a standing desk"];
    if (/chair/.test(slug)) return ["chair", "Choose a desk chair"];
    if (/walking-pad/.test(slug)) return ["walking-pad", "Fit an under-desk walking pad"];
    if (/light|litra|screenbar/.test(slug)) return ["lighting", "Light a desk or video call"];
    return ["meeting-accessories", "Equip a desk or meeting"];
  }
  if (product.site === "network") {
    if (product.category === "backup") return ["backup", "Keep the network powered"];
    if (/poe-switch/.test(slug)) return ["poe", "Power devices over Ethernet"];
    if (/mesh|zenwifi/.test(slug)) return ["mesh", "Choose a mesh Wi-Fi system"];
    if (/travel-router/.test(slug)) return ["travel-router", "Connect while travelling"];
    if (/router/.test(slug)) return ["router", "Choose a Wi-Fi router"];
    if (/modem/.test(slug)) return ["modem", "Replace a cable modem"];
    if (/switch/.test(slug)) return ["switch", "Add wired network ports"];
    if (/cable/.test(slug)) return ["cable", "Choose an Ethernet cable"];
    return ["adapter", "Connect a wired client"];
  }
  if (product.site === "smarthome") {
    if (/valve|shutoff/.test(slug)) return ["water-shutoff", "Add a water shutoff"];
    if (/leak|water-alarm/.test(slug)) return ["leak-alerts", "Get water-leak alerts"];
    if (/smart-lock|lock-2/.test(slug)) return ["lock", "Choose a door lock"];
    if (/doorbell/.test(slug)) return ["doorbell", "Choose a video doorbell"];
    if (/thermostat/.test(slug)) return ["thermostat", "Control heating and cooling"];
    if (/smart-plug/.test(slug)) return ["plug", "Control a plug-in appliance"];
    if (/presence|door-and-window/.test(slug)) return ["sensors", "Detect presence or open doors"];
    if (/hub/.test(slug)) return ["hub", "Choose a smart-home hub"];
    return ["automation", "Automate an existing fixture"];
  }
  if (product.site === "baby") {
    if (/washer/.test(slug)) return ["bottle-washer", "Wash bottles and pump parts"];
    if (/sterilizer/.test(slug)) return ["sterilizer", "Sterilize and dry cleaned bottles"];
    if (/carrier/.test(slug)) return ["carrier", "Choose a baby carrier"];
    if (/stroller/.test(slug)) return ["stroller", "Choose a travel stroller"];
    if (/warmer/.test(slug)) return ["warmer", "Warm milk or a bottle"];
    if (/monitor/.test(slug) || /infant-optics|nanit/.test(slug)) return ["monitor", "Choose a baby monitor"];
    if (/sound-machine/.test(slug)) return ["sound", "Choose a sound machine"];
    return ["daily-care", "Organize feeding and daily care"];
  }
  if (/air-purifier/.test(slug)) return ["air-purifier", "Compare room air purifiers"];
  if (/litter-box/.test(slug)) return ["litter-box", "Choose a litter box"];
  if (/camera/.test(slug)) return ["pet-camera", "Check in with a pet camera"];
  if (/feeder/.test(slug)) return ["feeder", "Plan feeding and food access"];
  if (/fountain/.test(slug)) return ["fountain", "Choose a water fountain"];
  if (/tracker/.test(slug)) return ["tracker", "Choose a dog tracker"];
  if (/bed/.test(slug)) return ["bed", "Choose a dog bed"];
  return ["cleaning", "Manage pet hair and household care"];
}

const attributeGroups: Array<[string, string, RegExp]> = [
  ["size", "Size & fit", /dimension|footprint|desktop|frame height|desk range|counter fit|door type|door fit|valve fit|sensing fit|monitor thickness|screen range/],
  ["capacity", "Capacity & limits", /capacity|child range|child limits|listed range|maximum load|weight range|monitor-only weight|listed monitor weight|pack|loading|rack claim|planning load|kit$/],
  ["connections", "Connections & controls", /ports|ethernet|network|protocol|radio|connectivity|connection$|controls|entry methods|positions|backhaul/],
  ["power", "Power & installation", /power|voltage|electrical|wiring|charging|battery|drain|mounting|mount$/],
  ["service", "Hub & ongoing costs", /subscription|service$|hub$|required roles|filter care|filter-life|warranty|returns|direct return/],
  ["materials", "Materials & care", /material|care$|cleaning|body$|liner|frame$/],
];

function attributesFor(product: Product): ShoppingChoice["attributes"] {
  return attributeGroups.flatMap(([key, label, pattern]) => {
    // Retain complete authored values and their field labels. These are not measured results.
    const fields = Object.entries(product.specs).filter(([name]) => pattern.test(name.toLowerCase())).slice(0, 2);
    return fields.length ? [{ key, label, value: fields.map(([name, value]) => `${name}: ${value}`).join(" · ") }] : [];
  });
}

// Each filter is tied to a named, non-negated specification. If that field changes,
// the filter drops out until the new value is reviewed; free-text bodies are never mined.
function requirementsFor(product: Product): ShoppingChoice["requirements"] {
  const requirements: ShoppingChoice["requirements"] = [];
  function add(id: string, label: string, field: string, expected: string | RegExp) {
    const value = product.specs[field];
    if (value && (typeof expected === "string" ? value === expected : expected.test(value))) requirements.push({ id, label, field, value });
  }
  add("fanless", "Fanless cooling", "Cooling", "Fanless");
  add("unmanaged", "Unmanaged switch", "Management", "Unmanaged");
  add("managed", "Managed switch features", "Management", /^(?:Easy Smart managed|Easy Smart Managed Essentials listed)$/);
  add("multi-gig-ports", "Listed 2.5GbE ports", "Ports", /^(?:5x2\.5GBASE-T RJ45|5 x 100Mbps\/1Gbps\/2\.5Gbps RJ45|8 × 2\.5GBASE-T RJ-45|4x 2\.5Gbps WAN\/LAN auto-sensing ports per unit)$/);
  add("energy-monitoring", "Energy monitoring in the maker app", "Energy monitoring", "Available in Tapo app; third-party availability may differ");
  add("thread", "Matter-over-Thread operating option", "Primary network", "Matter over Thread");
  add("thread", "Matter-over-Thread operating option", "Protocol", "Matter over Thread; BLE for commissioning");
  add("thread", "Matter-over-Thread operating option", "Protocols", "Thread/Matter or Zigbee");
  add("thread", "Matter-over-Thread operating option", "Connectivity", "Current manufacturer: choose Wi-Fi or Matter-over-Thread operating mode; not simultaneous");
  add("wifi-24", "2.4 GHz Wi-Fi connection", "Network", "2.4GHz Wi-Fi");
  add("replaceable-sensor-battery", "Replaceable sensor batteries", "Power", "2× replaceable CR2450 batteries");
  add("four-bottle-layout", "Four-bottle planning layout", "Capacity", "Four bottles in the manual; exact bottle/pump layout still needs care and fit checks.");
  add("four-bottle-layout", "Four-bottle planning layout", "Manual planning load", "Four bottles recommended; larger compatible loads require rack-clearance and detergent-dose checks.");
  add("eight-bottle-layout", "Up-to-eight-bottle layout", "Loading", "Up to eight bottles in a specified layout; separate four-bottle and example pump-set layouts");
  add("drain-hose", "External drain hose required", "Drain", "External hose; manufacturer describes a 0.75 m hose and no waste tank");
  add("displaylink", "DisplayLink driver path", "Driver", "DisplayLink required; manual install on macOS");
  add("native-display", "Native display path (host limits apply)", "Driver", "No display driver normally required");
  add("thunderbolt", "Thunderbolt host path", "Host", "Thunderbolt 4; backward compatibility varies by host");
  add("thunderbolt", "Thunderbolt host path", "Host", "Thunderbolt 4, Thunderbolt 5, or USB4 for full dual-display path");
  add("own-adapter", "Separate power adapter needed", "Power adapter", "Not included");
  add("outward-carry", "Outward carry mode (child fit checks apply)", "Front outward", "Manual: 14–about 30lb and strong, consistent head/neck control; confirm all fit checks");
  add("outward-carry", "Outward carry mode (child fit checks apply)", "Positions", "Front inward, front outward, and back carry");
  add("outward-carry", "Outward carry mode (child fit checks apply)", "Positions", "Front inward; outward after at least 5 months and independent upright head control. No back carry.");
  add("rfid-collar", "Dedicated RFID collar access", "Pet recognition", "Dedicated PETLIBRO RFID collar tag; not an implanted microchip");
  add("dry-kibble", "Dry-kibble feeding", "Allowed food", "Dry kibble, 2–15mm");
  return requirements;
}

function choiceFor(product: Product): ShoppingChoice {
  const [task, taskLabel] = taskFor(product);
  const src = editorialImageForDisplay(product.image);
  const alt = editorialImageAlt(src, product.imageAlt ?? product.name);
  const contextOnly = alt === "Editorial context image; not a photograph of the named product";
  const diagram = src.split(/[?#]/, 1)[0].endsWith(".svg") || alt.startsWith("Editorial ");
  return {
    id: `${product.site}:${product.slug}`, site: product.site, category: product.category,
    name: product.name, brand: product.brand, href: `/reviews/${product.slug}`, task, taskLabel,
    priceBand: product.priceBand, summary: product.summary, bestFor: product.bestFor,
    caution: product.cons[0] ?? "", purchaseCheck: product.purchaseCheck ?? product.cons[0] ?? "Read the model and installation checks before choosing.",
    retailerLinkProvided: product.offers.length > 0, revisedAt: product.updatedAt,
    ...(!contextOnly && src ? { image: { src, alt, role: diagram ? "diagram" as const : "product" as const } } : {}),
    requirements: requirementsFor(product), attributes: attributesFor(product),
    ...(meshShoppingFacts(product) ? {mesh:meshShoppingFacts(product)} : {}),
  };
}

export function shoppingChoicesForSite(site: SiteKey, category?: string): ShoppingChoice[] {
  const products = siteProducts(site)
    .filter(product => product.publicationStatus !== "draft" && !product.discoveryExcluded && !product.sitemapExcluded && (!category || product.category === category))
    .map(choiceFor);
  const formalAsins = new Set(siteProducts(site).map(product => product.asin).filter(Boolean));
  const referenceGuides = siteGuides(site).filter(guide => !formalAsins.has(guide.decisionPurchase?.asin));
  const references = guideShoppingChoices(site, referenceGuides).filter(choice => !category || choice.category === category);
  return [...products, ...references.filter(choice => !products.some(product => product.id === choice.id))];
}

export function allShoppingChoices(): ShoppingChoice[] {
  const sites: SiteKey[] = ["homeoffice", "network", "smarthome", "baby", "pet"];
  const groups = sites.map(site => shoppingChoicesForSite(site).sort((a,b)=>Number(b.retailerLinkProvided)-Number(a.retailerLinkProvided)));
  // Interleave categories so the first screen is a useful cross-section, not a site-by-site dump.
  return Array.from({ length: Math.max(...groups.map(group => group.length)) }, (_, index) => groups.flatMap(group => group[index] ? [group[index]] : [])).flat().map(choice => {
    const host = `https://${choice.site === "pet" ? "pets" : choice.site}.madabase.com`;
    return { ...choice, href: `${host}${choice.href}`, ...(choice.image ? { image: { ...choice.image, src: choice.image.src.startsWith("/") ? `${host}${choice.image.src}` : choice.image.src } } : {}) };
  });
}
