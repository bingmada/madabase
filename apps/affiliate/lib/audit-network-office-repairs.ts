import type { LocalizedMarketPage, LocalizedMarketVariant } from "./market-content";
import type { Guide, Product, Roundup } from "./types";

const articleDate = "December 1, 2026";
const e1lFormerProductUrl = "https://www.urevo.com/products/urevo-spacewalk-e1l-treadmill";
const urevoManualCenter = "https://www.urevo.com/pages/product-manual";
const oldFellowesSheet = "https://apps.fellowes.com/promos/dealers/shredders/sellsheets/household/2019_Shredder_60Cs.pdf";
const oldMicrosoftPortGuide = "https://learn.microsoft.com/en-us/troubleshoot/windows-server/printing/install-standard-tcp-ip-printer-port";
const microsoftPortHistory = "https://learn.microsoft.com/en-us/troubleshoot/windows-server/printing/standard-port-monitor-for-tcpip";
const oldCpiOverview = "https://www.chatsworth.com/en-us/resources/blogs/2021/cable-management-best-practices";
const oldFlukeOverview = "https://www.flukenetworks.com/blog/cabling-chronicles/best-practices-terminating-copper-cabling";

type Reference = { name: string; url: string; note?: string };

function e1lReferences(sources: Reference[] | undefined) {
  return sources?.map((source) => source.url === e1lFormerProductUrl
    ? {
        name: "UREVO official manual center: E1L and E1L Pro",
        url: urevoManualCenter,
        note: "The former E1L product URL opens an E1L Pro page as checked December 1, 2026. The manual center lists E1L separately. Use the cited URTM041 manual revision for E1L facts and match the supplied version; Pro specifications do not transfer.",
      }
    : source);
}

function replaceSection(
  sections: Array<{ heading: string; body: string }>,
  heading: string,
  body: string,
) {
  return sections.map((section) => section.heading === heading ? { ...section, body } : section);
}

/** Exact authored repairs only; offers, ASINs and original purchase holds stay untouched. */
export function repairNetworkOfficeProduct(product: Product): Product {
  if (product.site !== "homeoffice" || product.slug !== "urevo-smart-walking-pad") return product;
  return {
    ...product,
    updatedAt: articleDate,
    sources: e1lReferences(product.sources),
    editorialSections: product.editorialSections?.map((section) => section.heading === "Match URTM041 before ordering"
      ? {
          ...section,
          body: "The recorded B0H4QKZP56 listing identifies URTM041 / SpaceWalk E1L, while a separate manufacturer-part field says URTM025/URTM026. Confirm the selected and supplied unit rather than treating those codes as interchangeable. The former official E1L product URL now opens E1L Pro; its incline, load and dimensions do not describe the flat E1L here. The cited US V4.0 manual identifies URTM041, while the current manual index also links an older E1L revision. Match the instructions supplied with the actual unit and region.",
        }
      : section.heading === "Keep controls and US power within reach"
        ? {
            ...section,
            body: "The cited US URTM041 manual specifies 110–120 V AC and 478 W, grounding and the supplied power cord. It documents remote start/pause and speed controls; optional app functions do not prove suitability for desk work. The listed 0.6–4 mph range is not a prescribed work pace. Match the supplied remote and battery instructions to the received unit rather than the separate E1L Pro web page. Stop if controls cannot be used without an unsafe reach.",
          }
        : section),
    researchNote: "Documented fit research for the flat SpaceWalk E1L / URTM041. E1L Pro is a separate model. The cited US manual, supplied revision and conflicting retailer part field must be matched before relying on the specifications; the dated US offer observation has not been refreshed.",
  };
}

export function repairNetworkOfficeGuide(guide: Guide): Guide {
  if (guide.site === "homeoffice" && guide.slug === "macbook-dual-monitor-dock-chip-compatibility-guide") {
    const m6Source = {
      name: "Apple: MacBook Pro with M6 chip display support",
      url: "https://support.apple.com/en-us/149456",
      note: "Apple's November 5, 2026 page, checked December 1: base M6 MacBook Pro supports two external displays with the built-in display. Resolution, refresh rate, dock and cable path remain separate requirements; closing the lid does not add native display capacity.",
    };
    const rows = guide.comparisonTable?.rows.filter((row) => row.label !== "Base M6 MacBook Pro") ?? [];
    const m6Row = {
      label: "Base M6 MacBook Pro",
      values: [
        "Two external displays with the built-in display",
        "Use Apple's exact resolution/refresh-rate combinations and a documented dock/cable path; closing the lid does not add capacity",
      ],
    };
    const insertion = rows.findIndex((row) => row.label === "M1 Pro / M2 Pro / M3 Pro / M4 Pro");
    rows.splice(insertion < 0 ? rows.length : insertion, 0, m6Row);
    return {
      ...guide,
      updatedAt: articleDate,
      quickAnswer: "Two HDMI sockets on a dock do not prove that your MacBook can extend to two native displays. Base M1/M2 models normally support one; base M3 models support a second in Apple's supported closed-lid setup. M4/M5 MacBook Air and base M4/M5/M6 MacBook Pro support two alongside the built-in display. Check the exact model and resolution combination before selecting a dock.",
      comparisonTable: guide.comparisonTable ? { ...guide.comparisonTable, rows } : undefined,
      sections: guide.sections.map((section) => section.heading === "Check the complete display mode, not just the count"
        ? { ...section, body: section.body.replace("Closing an M4/M5 lid does not automatically create extra native display capacity.", "Closing the lid on the listed M4/M5 Air or base M4/M5/M6 Pro does not add native display capacity.") }
        : section),
      editorialMethod: [
        "The base M6 MacBook Pro branch was checked against Apple's current model-specific page on December 1, 2026. Earlier model rows retain their named manufacturer references. Suggested acceptance checks are owner actions, not completed Madabase dock tests.",
      ],
      sources: [...(guide.sources ?? []).filter((source) => source.url !== m6Source.url), m6Source],
    };
  }
  if (guide.site === "homeoffice" && guide.slug === "office-paper-shredders-vs-alternatives") {
    return {
      ...guide,
      updatedAt: articleDate,
      sections: guide.sections.map((section) => section.heading === "A separate manual-feed option for a small recurring pile"
        ? {
            ...section,
            body: section.body.replace("Compare the US 4606001 single unit only when its documented P-4 / 4×40 mm cut meets the actual document policy.", "The previously reviewed US 4606001 specification sheet listed P-4 / 4×40 mm; that historical sheet is no longer available at its former address. The accessible North American manual confirms the 4×40 mm cross-cut dimensions and operating limits, rather than a current security certification. Compare this single unit only after confirming the exact model's classification against the document policy."),
          }
        : section),
      sources: guide.sources?.filter((source) => source.url !== oldFellowesSheet).map((source) => source.url === "https://assets.fellowes.com/manuals/60Cs_406853_RevE_3L_NA_052517_SinglePages.pdf"
        ? { ...source, note: "North American 60Cs instructions support the 4×40 mm cut dimensions and quoted operating and safety limits. Match the received US 4606001 model and voltage. The historical P-4 classification came from the previously reviewed US sheet, now unavailable at its former address. A generic 4606004 sheet is not substituted; confirm the exact model's current classification separately." }
        : source),
    };
  }
  if (guide.site === "network" && guide.slug === "usb-print-servers-buying-guide") {
    return {
      ...guide,
      updatedAt: articleDate,
      sources: guide.sources?.map((source) => source.url === oldMicrosoftPortGuide
        ? { name: "Microsoft: standard TCP/IP port-monitor architecture (historical)", url: microsoftPortHistory, note: "Historical Windows Server 2003 port-monitor architecture, not PM1115U2 instructions or current Windows compatibility certification. Use the named StarTech model manual and Windows 10/11 setup FAQ for that device's queue and client procedure." }
        : source),
    };
  }
  if (guide.site === "network" && guide.slug === "rack-cable-management-panels-buying-guide") {
    return { ...guide, updatedAt: articleDate, sources: guide.sources?.filter((source) => source.url !== oldCpiOverview) };
  }
  if (guide.site === "network" && guide.slug === "network-punch-down-tools-buying-guide") {
    return { ...guide, updatedAt: articleDate, sources: guide.sources?.filter((source) => source.url !== oldFlukeOverview) };
  }
  if (guide.site === "homeoffice" && guide.sources?.some((source) => source.url === e1lFormerProductUrl)) {
    return { ...guide, updatedAt: articleDate, sources: e1lReferences(guide.sources) };
  }
  return guide;
}

export function repairNetworkOfficeRoundup(roundup: Roundup): Roundup {
  if (roundup.site !== "homeoffice" || !roundup.sources?.some((source) => source.url === e1lFormerProductUrl)) return roundup;
  return { ...roundup, updatedAt: articleDate, sources: e1lReferences(roundup.sources) };
}

function urevoVariants(variants: LocalizedMarketPage["variants"]): LocalizedMarketPage["variants"] {
  const gb: LocalizedMarketVariant = {
    ...variants.gb,
    quickAnswer: "Measure the stationary belt-surface height and your working position, then match the exact local model and supply. The cited flat E1L/URTM041 US reference has a 42.1 × 19.3 × 4.2-inch outside body and 35.43 × 15-inch walking area. The 4.2-inch outside height is not a measured step-up. Its 110–120 V US rating does not qualify a 230 V UK unit.",
    sections: replaceSection(variants.gb.sections, "Measure the entire workstation", "Mark the exact unit's outside footprint, rear clearance, desk crossbars, chair storage and cable path. Measure from the floor to the stationary belt surface where the user will stand, including permitted floor protection. Recheck keyboard, monitor and elbow positions using that measurement; the highest housing point is not belt-surface height."),
    checkoutChecks: ["Exact local model and matching supplied instructions", "Outside footprint, usable belt and separately measured belt-surface height", "Documented UK 230 V supply and plug; the US 110–120 V reference is not equivalent", "GBP price, seller, delivery, regional warranty and large-item returns"],
  };
  const ca: LocalizedMarketVariant = {
    ...variants.ca,
    quickAnswer: "Match the Canadian model, supply and supplied instructions, then check its outside body, usable walking area and measured belt-surface height against the workstation. The flat E1L/URTM041 US manual is a reference, not confirmation of the Canadian offer, warranty or received revision.",
    sections: replaceSection(variants.ca.sections, "Convert the listing into a floor plan", "Lay out the actual unit's full outside footprint and required rear clearance. Check desk crossbars, cable travel and chair storage. Measure the stationary belt surface separately from the highest point of the housing, then recheck keyboard and monitor adjustment at the user's working position."),
    checkoutChecks: ["Exact Canadian model, supplied manual, belt, speed and capacity", "Metric outside footprint, usable belt and measured stationary belt-surface height", "Canadian plug, documented voltage and cable route", "CAD price, seller, shipping, taxes, warranty and large-item returns"],
  };
  const de: LocalizedMarketVariant = {
    ...variants.de,
    quickAnswer: "Prüfen Sie das genaue regionale Modell, die nutzbare Lauffläche und die gemessene Höhe der ruhenden Bandoberfläche am Arbeitsplatz. Die zitierte US-Ausführung E1L/URTM041 ist für 110–120 V dokumentiert; sie bestätigt keine 230-V-Ausführung für Deutschland.",
    sections: replaceSection(variants.de.sections, "Den vollständigen Arbeitsplatz vermessen", "Markieren Sie Gehäuse, vorgeschriebenen Freiraum, Tischtraversen, Stuhlablage und Kabelroute des tatsächlichen Geräts. Messen Sie den Abstand vom Boden zur ruhenden Bandoberfläche einschließlich zulässigem Bodenschutz. Prüfen Sie damit Monitor, Tastatur und Ellenbogenposition; die höchste Gehäusestelle ist nicht die Höhe der Lauffläche."),
    checkoutChecks: ["Genaues regionales Modell, passende Anleitung, Tempo und Tragfähigkeit", "Gehäuse, nutzbare Lauffläche und gemessene Höhe der ruhenden Bandoberfläche", "Dokumentierte 230-V-Ausführung, passender Stecker und sichere Kabelführung", "Euro-Preis, Verkäufer, Lieferung, Garantie und Großgeräte-Rückgabe"],
  };
  const nl: LocalizedMarketVariant = {
    ...variants.nl,
    quickAnswer: "Controleer het exacte regionale model, het bruikbare loopvlak en de gemeten hoogte van het stilstaande bandoppervlak bij de werkplek. De aangehaalde Amerikaanse E1L/URTM041 is beschreven voor 110–120 V; dat bevestigt geen 230V-uitvoering voor Nederland.",
    sections: replaceSection(variants.nl.sections, "Meet de volledige werkplek", "Markeer de behuizing, voorgeschreven vrije ruimte, dwarsbalken van het bureau, stoelopslag en kabelroute van het werkelijke apparaat. Meet vanaf de vloer tot het stilstaande bandoppervlak, inclusief toegestane vloerbescherming. Controleer daarmee monitor, toetsenbord en elleboogpositie; het hoogste punt van de behuizing is niet de hoogte waarop u staat."),
    checkoutChecks: ["Exact regionaal model, passende handleiding, snelheid en draagvermogen", "Behuizing, bruikbaar loopvlak en gemeten hoogte van het stilstaande bandoppervlak", "Gedocumenteerde 230V-uitvoering, passende stekker en veilige kabelroute", "Europrijs, verkoper, levering, garantie en retour van grote apparatuur"],
  };
  return { gb, ca, de, nl };
}

function be67Variants(variants: LocalizedMarketPage["variants"]): LocalizedMarketPage["variants"] {
  return {
    gb: {
      ...variants.gb,
      quickAnswer: "Use the US BE67 two-pack research to plan a possible 10GbE path, then establish the actual UK model, radio specification, node quantity and supplied power adapters. The linked US package does not verify an equivalent UK offer. Keep a suitable existing router or a lower Deco tier when placement or coverage is the actual constraint.",
      sections: replaceSection(variants.gb.sections, "Match the UK hardware and pack", "The researched US pack contains two nodes; this does not establish a UK version or package. Confirm the exact local model, supported radios, port layout, actual node count and the UK power adapter supplied for each node. Compare equivalent quantities only after those details and regional support are documented."),
      checkoutChecks: ["Exact documented UK model; no equivalence inferred from a similar name", "Verified node count and UK power adapters for every node", "10GbE path and supported regional radios, ports and firmware", "GBP seller, delivery, warranty and return terms for the actual offer"],
    },
    ca: {
      ...variants.ca,
      quickAnswer: "Use the US BE67 two-pack research to identify whether a complete 10GbE path would help. Confirm the Canadian model, radio and port layout, node quantity, supplied power and support independently. A US package or redirect does not verify a Canadian offer; keep a lower tier when the actual bottleneck does not need this upgrade.",
      checkoutChecks: ["Exact Canadian model and separately confirmed node quantity", "ISP gateway or fibre-terminal operating plan", "Supported regional radios, complete 10GbE path and supplied power", "CAD seller, shipping, taxes, warranty and returns for the actual offer"],
    },
    de: {
      ...variants.de,
      title: "TP-Link Deco BE67: US-Modellreferenz und Kaufprüfung für Deutschland",
      quickAnswer: "Die Recherche beschreibt das US-BE67-Zweierpaket. Prüfen Sie ein konkretes deutsches oder EU-Modell mit Funkfreigabe, Anschlüssen, Knotenzahl und Netzteilen separat; ein US-Link bestätigt kein gleichwertiges Angebot. Ein 10GbE-Pfad lohnt sich nur bei einem passenden tatsächlichen Engpass.",
      sections: replaceSection(variants.de.sections, "EU-Modell und Set eindeutig zuordnen", "Das recherchierte US-Paket enthält zwei Knoten. Daraus folgt weder ein verfügbares EU-Modell noch eine entsprechende Set-Größe. Prüfen Sie Modellkennung, regionale Funkfreigabe, Portanordnung, tatsächliche Knotenzahl und ein passendes mitgeliefertes Netzteil für jeden Knoten separat."),
      checkoutChecks: ["Genaues dokumentiertes deutsches oder EU-Modell", "Separat bestätigte Knotenzahl und passende Netzteile", "Regionale Funkfreigabe, Anschlüsse, Routermodus und vollständiger 10GbE-Pfad", "Euro-Preis, Verkäufer, Versand, regionale Garantie und Rückgabe"],
    },
    nl: {
      ...variants.nl,
      quickAnswer: "Het onderzoek beschrijft het Amerikaanse BE67-pakket met twee nodes. Controleer een concreet Nederlands of EU-model, toegestane radiofuncties, poorten, nodeaantal en voedingen afzonderlijk; een Amerikaanse link bevestigt geen gelijkwaardig lokaal aanbod. Een 10GbE-pad helpt alleen bij een werkelijk passend knelpunt.",
      checkoutChecks: ["Exact gedocumenteerd Nederlands of EU-model", "Afzonderlijk bevestigd nodeaantal en geschikte voedingen", "Regionale radiofuncties, poorten, routermodus en volledig 10GbE-pad", "Europrijs, verkoper, levering, regionale garantie en retour"],
    },
  };
}

/** No new regional ASIN, merchant offer, voltage equivalence or pack identity is invented. */
export function repairNetworkOfficeMarketPage(page: LocalizedMarketPage): LocalizedMarketPage {
  if (page.route !== "reviews") return page;
  if (page.site === "homeoffice" && page.slug === "urevo-smart-walking-pad") {
    return {
      ...page,
      updatedAt: articleDate,
      sourceLinks: e1lReferences(page.sourceLinks),
      commercePausedReason: "This is a US E1L/URTM041 research reference, not a verified local purchase. The cited US manual specifies 110–120 V; establish the actual regional model, supply and supplied instructions separately. E1L Pro is a different model.",
      variants: urevoVariants(page.variants),
    };
  }
  if (page.site === "network" && page.slug === "tp-link-deco-be67-wifi-7-mesh") {
    return {
      ...page,
      updatedAt: articleDate,
      commercePausedReason: "This research identifies the US BE67 two-pack. The exact regional model, radios, node quantity, supplied power and local offer have not been independently established; a US link or redirect does not establish equivalence.",
      variants: be67Variants(page.variants),
    };
  }
  return page;
}
