import { siteProducts } from "./content";
import { amazonFamilyProductIdentity, amazonFamilyProductInventory, findAmazonFamilyProduct } from "./amazon-family-products";
import { amazonAsinAffiliateUrl } from "./affiliate-tracking";
import type { AffiliateOffer, SiteKey } from "./types";
import { activeComponentOffers, componentAffiliateOffer, activeUpgradeOffers, upgradeAffiliateOffer } from "./upgrade-offers";
import { explicitCommerceAlternatives } from "./commerce-paths";
import { authorizedCjOffers } from "./cj-offers";
import { setups } from "../../shared/setups/catalog";

const commerceSites: SiteKey[] = ["network", "smarthome", "homeoffice", "baby", "pet",];

export function commerceInventoryAsin(product: { asin?: string; specs: Record<string, string>; offers: AffiliateOffer[] }) {
  const declared = product.asin ?? product.specs.ASIN;
  if (declared) return declared;
  // Older product records store their identity only in the authored offer URL.
  // Recover a single exact identity without choosing between differing offers.
  const asins = new Set(product.offers.flatMap((offer) => {
    try {
      const url = new URL(offer.url);
      const asin = url.hostname === "www.amazon.com" || url.hostname === "amazon.com"
        ? url.pathname.match(/\/dp\/([A-Z0-9]{10})(?:\/|$)/i)?.[1].toUpperCase() : undefined;
      return asin ? [asin] : [];
    } catch { return []; }
  }));
  return asins.size === 1 ? [...asins][0] : undefined;
}

// Read the same published, offer-filtered objects used by the rendered pages.
// Family slugs must include the exact ASIN; accepting a prefix alone loses identity.
export function publishedCommerceInventory() {
  return [
    ...authorizedCjOffers.filter((offer) => offer.publicationStatus !== "draft"
      && !siteProducts(offer.site).some((product) => product.slug === offer.productSlug)).map((offer) => ({
      site: offer.site, slug: offer.productSlug, catalogSlug: offer.familySlug ?? offer.productSlug,
      asin: undefined,
      offers: [{merchant:`${offer.merchantName} via CJ`,url:`/go/cj/${offer.token}`,label:`Check ${offer.productName ?? offer.productSlug}`,priceNote:offer.variantLabel ?? "Confirm the exact variant and current merchant terms."}],
      kind: "cj-family" as const,
    })),
    ...explicitCommerceAlternatives().map((product) => ({
      site: product.site, slug: product.slug, catalogSlug: product.slug,
      asin: product.asin, offers: product.offers, kind: "explicit-alternative" as const,
    })),
    ...activeComponentOffers().map((item) => ({site:item.site,slug:item.slug,catalogSlug:"compatibility/mini-pcs",asin:item.asin,offers:[componentAffiliateOffer(item)],kind:"guide-offer" as const})),
    ...activeUpgradeOffers().map((item) => ({site:item.site, slug:item.slug, catalogSlug:item.guide, asin:item.asin, offers:[upgradeAffiliateOffer(item)], kind:"guide-offer" as const})),
    ...commerceSites.flatMap((site) => siteProducts(site).filter((product) => product.publicationStatus !== "draft").map((product) => ({
      site, slug: product.slug, catalogSlug: product.slug,
      asin: commerceInventoryAsin(product),
      offers: product.offers,
      kind: "product" as const,
    }))),
    ...amazonFamilyProductInventory().filter((product) => product.publicationStatus !== "draft").map((product) => ({
      site: product.site,
      slug: amazonFamilyProductIdentity(product).slug,
      catalogSlug: `family-${product.familySlug}`,
      asin: product.asin,
      offers: findAmazonFamilyProduct(product.site, product.familySlug)?.offerBlock ? [] : [{
        merchant: "Amazon US", url: amazonAsinAffiliateUrl(product.site, product.asin),
        label: "Check this exact ASIN on Amazon", priceNote: "Confirm the exact variant before checkout.",
      }] as AffiliateOffer[],
      kind: "family" as const,
    })),
  ];
}

export function isPublishedCommerceClick(site: string, slug: string, merchant: string) {
  if (slug.startsWith("setup-") && merchant === "Amazon US" &&
    setups.some(row => row.site === site && row.options.some(o => "setup-" + o.asin.toLowerCase() === slug))) return true;
  return publishedCommerceInventory().some((product) =>
    product.site === site && product.slug === slug
    && product.offers.some((offer) => offer.merchant === merchant),
  );
}
