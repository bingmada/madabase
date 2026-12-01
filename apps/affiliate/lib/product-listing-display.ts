import { findAmazonOfferBlock } from "./amazon-offer-blocks";
import type { Product } from "./types";

/** A rejected identifier stays available to the commerce hold, not as a product fact. */
export function hasRejectedListingIdentity(product: Product) {
  return findAmazonOfferBlock(product)?.status === "identity-drift";
}

export function safeProductListingReference(product: Product) {
  if (hasRejectedListingIdentity(product)) return "Original retailer identifier rejected; see model note";
  const asin = (product.asin ?? product.specs.ASIN)?.trim();
  if (asin && /^[A-Z0-9]{10}$/i.test(asin)) return `ASIN ${asin}`;
  return product.specs["Retailer listing anchor"] ?? `Category reference: ${product.category}`;
}

/** Presentation only. Never delete/reassign asin or specs.ASIN to suppress a label. */
export function productSpecificationEntriesForDisplay(product: Product) {
  const rejected = hasRejectedListingIdentity(product);
  return Object.entries(product.specs).map(([label, value]): [string, string] =>
    rejected && label === "ASIN"
      ? ["Rejected historical identifier", `${value} — different product; original purchase paused`]
      : [label, value],
  );
}
