"use client";
import { ShoppingBrowser } from "../../shared/ShoppingBrowser";
import type { CatalogPurchase } from "@/lib/catalog-purchase";
import type { SiteGridProps } from "./SiteShoppingBrowser";
import { AffiliateButton } from "./AffiliateButton";

export function CatalogGrid({
  purchases,
  ...props
}: SiteGridProps & { purchases: Record<string, CatalogPurchase> }) {
  return (
    <ShoppingBrowser
      {...props}
      renderPurchaseAction={(id, position) => {
        const purchase = purchases[id];
        return purchase ? (
          <AffiliateButton
            {...purchase}
            resolveCreatorsListing={false}
            appearance="card"
            position={position}
          />
        ) : null;
      }}
    />
  );
}
