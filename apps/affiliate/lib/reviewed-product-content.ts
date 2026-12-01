import data from "../config/reviewed-product-content.json";
import type { Product } from "./types";
import { repairBabyPetProduct } from "./audit-baby-pet-repairs";
import { repairNetworkOfficeProduct } from "./audit-network-office-repairs";
import { repairSmartHomeProduct } from "./audit-smarthome-repairs";

type ProductRepair = Partial<Pick<Product, "name" | "amazonTitle" | "summary" | "verdict" | "bestFor" | "rating" | "scores" | "pros" | "cons" | "specs" | "evidence" | "sources" | "purchaseCheck" | "purchaseAlternatives" | "updatedAt" | "researchNote" | "editorialSections">>;
const repairs = data as Record<string, ProductRepair>;

export function applyReviewedProductContent(product: Product): Product {
  const repair = repairs[`${product.site}:${product.slug}`];
  return repairSmartHomeProduct(repairNetworkOfficeProduct(repairBabyPetProduct(repair ? { ...product, ...repair } : product)));
}
