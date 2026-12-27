import type { Guide, Product, Roundup } from "./types";

// Editorial corrections from the December 1 audit. These functions do not
// qualify a merchant, refresh an offer observation, or change a held identity.
const editorialDate = "December 1, 2026";

type Citation = NonNullable<Guide["sources"]>[number];

const oldBrezzaProduct = "https://babybrezza.com/products/safe-smart-bottle-warmer";
const brezzaManualDirectory = "https://babybrezza.com/pages/user-manuals-united-states/1000";
const brezzaHistoricalNote = "Historical manufacturer product reference for the Bluetooth and two-mode description. The bare product URL could not be retrieved on December 1, 2026; an older indexed copy is not a current offer or a matched BRZ0088 instruction manual. Do not transfer settings or electrical data from BRZ00139 or BRZ0084.";

function changed<T extends { updatedAt?: string }>(original: T, patch: Partial<T>): T {
  if (Object.entries(patch).every(([key, value]) => Object.is(original[key as keyof T], value))) return original;
  return { ...original, ...patch, updatedAt: editorialDate };
}

function repairBrezzaSources(sources: Citation[] | undefined): Citation[] {
  let updated = false;
  const result = (sources ?? []).map((source) => {
    if (source.url !== oldBrezzaProduct || source.note === brezzaHistoricalNote) return source;
    updated = true;
    return { ...source, name: "Baby Brezza Smart Bottle Warmer — historical product reference", note: brezzaHistoricalNote };
  });
  if (!result.some((source) => source.url === brezzaManualDirectory)) {
    result.push({
      name: "Baby Brezza US product-manual directory",
      url: brezzaManualDirectory,
      note: "Official directory opened December 1, 2026. It lists separate Safe + Smart and Bottle & Breastmilk Warmer manuals; the reviewed BRZ0084 file is not proof of BRZ0088 applicability. Match the supplied model and instructions before use. No current retail availability is established.",
    });
    updated = true;
  }
  return updated ? result : sources ?? result;
}

const carrierOptionLimits: Record<string, string> = {
  "babybjorn-carrier-harmony": "The separate Omni Breeze option does not provide Harmony’s front-buckle layout; compare the caregiver’s fastening access before choosing a different carrier.",
  "babybjorn-carrier-mini-3d-mesh": "The separate Omni Breeze option is a waist-belt, multi-position carrier, not the Mini’s compact front-only format.",
  "momcozy-purehug-baby-carrier": "The separate Omni Breeze option is not a like-for-like PureHug budget or fabric choice; compare the actual carrying job and complete price.",
  "bc-babycare-hexa-effortless-carrier": "The separate Omni Breeze option does not provide Hexa’s detachable rigid hip seat or its standalone supported-seat task.",
  "ergobaby-omni-breeze-carrier": "The shop link opens Omni Classic Mesh in Midnight Blue. Breeze fit instructions apply only to Breeze. Use the Classic manual for the child’s size, supported position and setup.",
};

export function repairBabyPetProduct(product: Product): Product {
  if (product.site !== "baby") return product;

  if (product.slug === "ubbi-steel-diaper-pail") return changed(product, { category: "gear" });

  if (product.slug === "baby-brezza-smart-bottle-warmer") {
    const sections = product.editorialSections?.map((section) => section.heading === "Match BRZ0088 before borrowing another manual"
      && section.body.includes("current official product page")
      ? {
          ...section,
          body: "The selected Amazon item lists BRZ0088. The older Safe + Smart instruction file identifies BRZ00139, and another file in the official US directory identifies BRZ0084. Neither establishes the supplied BRZ0088 settings, electrical rating or procedure. The dated manufacturer product reference describes Bluetooth and two warming modes; its bare URL was not retrievable in the December 1 source check. Match the received label and instructions, and confirm app requirements before use. No temperature or app-performance test is supplied by this comparison.",
        }
      : section);
    const editorialSections = sections?.some((section, index) => section !== product.editorialSections?.[index]) ? sections : product.editorialSections;
    return changed(product, { sources: repairBrezzaSources(product.sources), editorialSections });
  }

  const limit = carrierOptionLimits[product.slug];
  if (!limit) return product;
  if (product.purchaseCheck?.startsWith(limit)) return product;
  const originalCheck = product.purchaseCheck ?? "Keep the original Onyx Black purchase held until its own offer is verified. Match the selected carrier’s supplied regional instructions and the child’s position-specific size, development and fit requirements.";
  return changed(product, { purchaseCheck: `${limit} ${originalCheck}` });
}

const boosterFamily = "table-booster-seats";
const boosterObservationHeading = "Dated US offer record — November 1, 2026";
const boosterObservationBody = "On November 1, 2026, the selected Buy New ASIN B0DQVH7FBM identified 16983-047 / UPC 074451999091 and showed Amazon.com as seller and shipper, with expanded conditional free 90-day refund/replacement terms. This is a dated observation, not a current stock or return guarantee. The older B01M8QX6OE identity remains blocked. Match the supplied colour and manual, unaided-sitting requirements and every child, chair and strap condition before purchase or use.";

function repairBoosterSources(sources: Citation[] | undefined): Citation[] | undefined {
  if (!sources) return sources;
  const repaired = sources.map(source => {
    if (source.url !== "https://www.amazon.com/dp/B0DQVH7FBM") return source;
    if (source.note?.startsWith("Current 16983-047 identity re-observed") && source.note.includes("October 23")) {
      return { ...source, name: "Historical October 23 US retailer observation — superseded November 1", note: "Historical US ZIP 10001 observation from October 23, 2026: the 16983-047 listing had no featured offer and one new third-party offer from and fulfilled by Shopific LLC; its return terms were not established. The earlier self-sold observation was already historical at that time. This seller record was superseded by the separate November 1 observation below; neither establishes live stock. Grey 16983-091 was observed separately and was not substituted or qualified by this record." };
    }
    if (source.note?.startsWith("The current Buy New ASIN B0DQVH7FBM") && source.note.includes("November 1")) {
      return { ...source, name: "Dated November 1 US offer — Ingenuity Deluxe Comfort 16983-047", note: boosterObservationBody };
    }
    return source;
  });
  return repaired.some((source, index) => source !== sources[index]) ? repaired : sources;
}

const sourceRepairs: Record<string, { old: string; replacement: Citation }> = {
  "pet-carrier-backpacks-buying-guide": {
    old: "https://catvets.com/guidelines/practice-guidelines/feline-friendly-handling-guidelines",
    replacement: {
      name: "FelineVMA / AAFP / ISFM: 2022 Cat Friendly Veterinary Interaction Guidelines",
      url: "https://catvets.com/resource/aafp-isfm-cat-friendly-veterinary-interaction-guidelines/",
      note: "Current publisher resource opened December 1, 2026; it identifies the 2022 guideline as replacing the 2011 handling guideline. General fear, handling and carrier-acclimation context, not a Texsens product test, temperature measurement or approval for a particular trip.",
    },
  },
  "dog-exercise-pens-buying-guide": {
    old: "https://www.akc.org/expert-advice/training/how-to-crate-train-your-dog-in-nine-easy-steps/",
    replacement: {
      name: "AKC: How to Crate Train Your Dog",
      url: "https://www.akc.org/expert-advice/training/how-to-crate-train-dog/",
      note: "Current official article opened December 1, 2026. Gradual, positive confinement and distress boundaries are general training context; a crate and an exercise pen are different products. This does not qualify the selected pen’s assembly or unattended use.",
    },
  },
  "airline-dog-crates-buying-guide": {
    old: "https://www.iata.org/en/youandiata/travelers/travel-tips/traveling-with-pets/",
    replacement: {
      name: "IATA: Traveling with Pets",
      url: "https://www.iata.org/en/youandiata/travelers/traveling-with-pets/",
      note: "Current official passenger page opened December 1, 2026. Operating-airline and itinerary requirements remain separate; this is neither approval of the SportPet kennel nor a claim to have verified every provision of the paid Live Animals Regulations.",
    },
  },
};

export function repairBabyPetGuide(guide: Guide): Guide {
  if (guide.site === "baby") {
    if (["diaper-pail-replacement-bag-annual-cost-guide", "baby-wipe-warmers-buying-guide"].includes(guide.slug)) return changed(guide, { category: "gear" });
    if (guide.familySlug !== boosterFamily) return guide;

    const sections = guide.sections.map((section) => {
      if (section.heading === "Current selected US offer and remaining checks"
        && section.body.includes("B0DQVH7FBM") && section.body.includes("November 1")) {
        return { ...section, heading: boosterObservationHeading, body: boosterObservationBody };
      }
      if (guide.slug === "table-booster-seats-buying-guide"
        && section.heading === "Confirm the exact unit and offer"
        && section.body.includes("On October 23 it had no featured offer")) {
        return {
          ...section,
          body: "The selected reference is single 16983-047, ASIN B0DQVH7FBM, with a Teal title and Aqua/Grey colour wording. The November 1 seller observation above supersedes the earlier October 23 offer record; neither is a live checkout quote. Confirm the selected condition, seller, delivery and return terms. Grey 16983-091 has a separate ASIN and is not established here as a successor or a substitute for this selection.",
        };
      }
      if (guide.slug === "table-booster-seats-vs-alternatives"
        && section.heading === "Keep the arrangement that already works"
        && section.body.includes("currently has only a third-party offer")) {
        return {
          ...section,
          body: "There is no need to replace an existing feeding seat solely to move closer to the table or buy a smaller-looking product. Check continued child fit, condition and permitted use. Compare a new format only when it resolves a specific problem with transfers, usable space or cleaning and all its own conditions can be met. Use the dated November 1 offer record above instead of the earlier third-party-only observation, then check actual checkout terms. A compact fold is not a reason to accept unclear sale or return conditions.",
        };
      }
      return section;
    });
    const sources = repairBoosterSources(guide.sources);
    return sections.some((section, index) => section !== guide.sections[index]) || sources !== guide.sources ? changed(guide, { sections, sources }) : guide;
  }

  if (guide.site !== "pet") return guide;
  if (guide.slug === "wet-food-automatic-feeders-ownership-cost-and-maintenance") {
    return changed(guide, {
      title: "Wet-Food Feeder Care: Powered Cooling, Trays & Food",
      dek: "Include permitted food-contact cleaning, electricity, food handling and a backup meal plan for an actively cooled feeder.",
      searchQuestion: "What upkeep does a powered-cooling wet-food feeder require?",
    });
  }
  const repair = sourceRepairs[guide.slug];
  if (!repair || !guide.sources?.some((source) => source.url === repair.old)) return guide;
  return changed(guide, { sources: guide.sources.map((source) => source.url === repair.old ? repair.replacement : source) });
}

export function repairBabyPetRoundup(roundup: Roundup): Roundup {
  if (roundup.site !== "baby" || roundup.slug !== "philips-avent-scf358-vs-baby-brezza-smart-bottle-warmer") return roundup;
  const sections = roundup.sections?.map((section) => section.heading === "Choose the simpler control loop"
    && section.body.includes("current Smart product page")
    ? {
        ...section,
        body: "Compare SCF358/00 when a physical dial and a water-bath routine suit the household. The dated Baby Brezza product reference describes two modes and Bluetooth alerts; its bare URL was not retrievable in the December 1 source check. The selected BRZ0088 has not been mapped to the reviewed BRZ00139 or BRZ0084 manuals. Confirm its supplied instructions and app requirements rather than importing another model’s settings.",
      }
    : section);
  const repairedSections = sections?.some((section, index) => section !== roundup.sections?.[index]) ? sections : roundup.sections;
  return changed(roundup, { sources: repairBrezzaSources(roundup.sources), sections: repairedSections });
}
