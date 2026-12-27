import type { Guide, SiteKey } from "./types";
import type { ShoppingChoice } from "../../shared/shopping";
import { amazonFamilyProductIdentity, findAmazonFamilyProduct } from "./amazon-family-products";

type GuideChoice = Pick<ShoppingChoice, "name" | "brand" | "task" | "taskLabel" | "priceBand" | "summary" | "bestFor" | "attributes" | "requirements"> & {
  site: SiteKey;
  guideSlug: string;
  asin: string;
};

// These are reviewed models already covered by a guide, not automatically
// published inventory. Keep one evidence URL and the existing commerce identity.
const selections: GuideChoice[] = [
  {
    site: "baby", guideSlug: "bottle-washer-vs-sterilizer-vs-dryer-guide", asin: "B0DDLGJG5J",
    name: "Baby Brezza Bottle Washer Pro — Charcoal", brand: "Baby Brezza",
    task: "bottle-washer", taskLabel: "Wash bottles and pump parts", priceBand: "$$$",
    summary: "A tank-based bottle washer to compare when a drain hose cannot reach the sink.",
    bestFor: "A compatible four-bottle load with access to fill and empty separate tanks",
    attributes: [
      { key: "capacity", label: "Capacity & limits", value: "Maker lists up to four bottles. Mixed parts and wearable-pump racks need their own fit check." },
      { key: "power", label: "Installation & drainage", value: "Separate clean- and waste-water tanks; filling and emptying remain part of each routine." },
      { key: "service", label: "Ongoing care", value: "Dedicated detergent, filter and jet care; wearable-pump rack sold separately." },
    ],
    requirements: [{ id: "tank-drain", label: "Separate waste-water tank", field: "Drainage", value: "Tank-based Bottle Washer Pro; not the hose-draining ProWash360" }],
  },
  {
    site: "homeoffice", guideSlug: "monitor-color-calibrators-buying-guide", asin: "B0C836NB5X",
    name: "Calibrite Display Pro HL — CCDIS3HL", brand: "Calibrite",
    task: "display-calibration", taskLabel: "Profile and validate a display", priceBand: "$$",
    summary: "A display colorimeter for a workflow that needs measured profiles and repeatable validation.",
    bestFor: "An editing workflow with a supported display, operating system and PROFILER version",
    attributes: [
      { key: "connections", label: "Connection", value: "USB-C with USB-A adapter; confirm current software and host requirements." },
      { key: "capacity", label: "Documented measurement limit", value: "Maker lists up to 3,000 nits. This does not establish every HDR or hardware-calibration workflow." },
      { key: "service", label: "Software & service", value: "Check software tier, OS and regional warranty. The dated retailer observation involved an import offer." },
    ], requirements: [],
  },
  {
    site: "pet", guideSlug: "wireless-pump-pet-fountains-buying-guide", asin: "B09QRH6L3M",
    name: "PETKIT Eversweet 3 Pro — P4108", brand: "PETKIT",
    task: "fountain", taskLabel: "Choose a water fountain", priceBand: "$",
    summary: "A plug-in fountain with a wireless pump inside the bowl; its base still needs USB power.",
    bestFor: "A level indoor site with protected power and a regular water-check and cleaning routine",
    attributes: [
      { key: "power", label: "Power", value: "Original P4108 sheet: 5 V / 2 W. USB power is required; the selected retail option excludes the adapter." },
      { key: "connections", label: "Controls", value: "Bluetooth; remote functions need a separately confirmed compatible PETKIT main device." },
      { key: "materials", label: "Care & suitability", value: "Keep the electrical base dry. Original instructions exclude pets under three months; pump revision and cleaning permissions must match." },
    ], requirements: [],
  },
  {
    site: "baby", guideSlug: "table-booster-seats-buying-guide", asin: "B0DQVFC92P",
    name: "Ingenuity Deluxe Comfort 16983-091 (Grey)", brand: "Ingenuity",
    task: "dining-booster", taskLabel: "Fit a dining booster to a chair", priceBand: "$",
    summary: "A chair-mounted dining booster to compare after checking the child, adult chair and restraint instructions.",
    bestFor: "A child and supporting chair that meet every condition in the supplied regional instructions",
    attributes: [
      { key: "size", label: "Fit", value: "Check the adult chair, unaided-sitting readiness and every model-specific child limit before purchase." },
      { key: "materials", label: "Attachment & use", value: "Both chair attachments and the child harness are required. The tray does not replace either restraint." },
    ], requirements: [],
  },
];

export function guideShoppingChoices(site: SiteKey, guides: readonly Guide[]): ShoppingChoice[] {
  return selections.filter(row => row.site === site).flatMap(row => {
    const guide = guides.find(item => item.slug === row.guideSlug && !item.sitemapExcluded && !item.discoveryExcluded);
    const family = guide?.familySlug && findAmazonFamilyProduct(site, guide.familySlug);
    // A changed variant or withdrawn family cannot silently inherit the card.
    if (!guide?.decisionPurchase || !family || family.asin !== row.asin || guide.decisionPurchase.asin !== row.asin) return [];
    const { guideSlug, asin, ...copy } = row;
    void asin;
    return [{ ...copy, id: `${site}:${amazonFamilyProductIdentity(family).slug}`, category: guide.category,
      href: `/guides/${guideSlug}`, caution: guide.decisionPurchase.stop,
      purchaseCheck: `${guide.decisionPurchase.qualifies} ${guide.decisionPurchase.stop}`,
      retailerLinkProvided: !family.offerBlock && guide.purchaseFlow !== "task-links",
      revisedAt: guide.updatedAt,
    }];
  });
}
