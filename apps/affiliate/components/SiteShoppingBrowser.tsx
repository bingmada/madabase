import { extraModels } from "../../shared/setups/catalog";
import { type ExtraModel } from "../../shared/setups/model";
import { catalogPurchases } from "@/lib/catalog-purchase";
import type { SiteKey } from "@/lib/types";
import type { ShoppingChoice } from "../../shared/shopping";
import { CatalogGrid } from "./CatalogGrid";

export type SiteGridProps = {
  initialSite: SiteKey;
  choices: ShoppingChoice[];
  title?: string;
  compact?: boolean;
  category?: string;
  extras?: ExtraModel[];
};
export function SiteShoppingBrowser(props: SiteGridProps) {
  return (
    <CatalogGrid
      {...props}
      extras={extraModels(props.initialSite, props.category)}
      purchases={catalogPurchases(props.initialSite, props.choices)}
    />
  );
}
