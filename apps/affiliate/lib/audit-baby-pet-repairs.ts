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
    return guide;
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
