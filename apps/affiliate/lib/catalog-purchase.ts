import { cache } from "react";
import type { ShoppingChoice } from "../../shared/shopping";
import { publishedCommerceInventory } from "./commerce-inventory";
import type { AffiliateOffer, SiteKey } from "./types";

export type CatalogPurchase = {
  site: SiteKey;
  product: {
    slug: string;
    name: string;
    asin?: string;
    specs: Record<string, string>;
  };
  offer: AffiliateOffer;
};

// The catalogue may also list held models, upgrade parts and related products.
// Only promote a unique published offer for the exact choice on this site.
const inventory = cache(() =>
  publishedCommerceInventory().filter(
    (item) => item.kind === "product" || item.kind === "family",
  ),
);
export function catalogPurchases(site: SiteKey, choices: ShoppingChoice[]) {
  const result: Record<string, CatalogPurchase> = {};
  const items = inventory().filter((item) => item.site === site);
  for (const choice of choices) {
    if (choice.site !== site || !choice.retailerLinkProvided) continue;
    const matches = items.filter(
      (item) => choice.id === `${site}:${item.slug}`,
    );
    if (matches.length !== 1 || matches[0].offers.length !== 1) continue;
    const {
      slug,
      asin,
      offers: [offer],
    } = matches[0];
    if (offer.merchant.startsWith("Amazon")) {
      if (
        !asin ||
        !/^[A-Z0-9]{10}$/.test(asin) ||
        offer.url.split("?")[0] !== `https://www.amazon.com/dp/${asin}`
      )
        continue;
    } else if (
      !offer.merchant.endsWith(" via CJ") ||
      !/^\/go\/cj\/[a-zA-Z0-9_-]+$/.test(offer.url)
    )
      continue;
    result[choice.id] = {
      site,
      product: { slug, asin, name: choice.name, specs: {} },
      offer,
    };
  }
  return result;
}
