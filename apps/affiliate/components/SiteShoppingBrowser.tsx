import { catalogPurchases } from "@/lib/catalog-purchase";
import type { SiteKey } from "@/lib/types";
import type { ShoppingChoice } from "../../shared/shopping";
import { CatalogGrid } from "./CatalogGrid";

export type SiteGridProps = {
  initialSite: SiteKey;
  choices: ShoppingChoice[];
  title?: string;
  compact?: boolean;
};
export function SiteShoppingBrowser(props: SiteGridProps) {
  return (
    <CatalogGrid
      {...props}
      purchases={catalogPurchases(props.initialSite, props.choices)}
    />
  );
}
