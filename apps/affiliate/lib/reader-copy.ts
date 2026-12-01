import { cache } from "react";

// Normalize display whitespace only. Evidence, negations and model-specific
// qualifications belong to the authored page and must survive every renderer.
export function conciseReaderCopy(value: string) {
  return value.replace(/\s{2,}/g, " ").trim();
}

const copyFields = new Set(["body", "summary", "verdict", "dek", "intro", "quickAnswer", "answer", "note", "researchNote", "purchaseCheck", "detail", "limits", "values"]);
const copyLists = new Set(["editorialMethod", "methodology", "pros", "cons", "evidence"]);
const preservedFields = new Set(["externalTests", "specs", "offers", "decisionPurchase", "governance", "communityEvidence"]);

// React resets this memoization for each server request. Repeated catalogue
// lookups can reuse the same transformation without retaining stale offers
// or mutable content between requests.
export const withConciseReaderCopy = cache(function withConciseReaderCopy<T>(value: T): T {
  function visit(item: unknown, field = ""): unknown {
    if (preservedFields.has(field)) return item;
    if (typeof item === "string") return copyFields.has(field) || copyLists.has(field)
      ? conciseReaderCopy(item) : item;
    if (Array.isArray(item)) {
      const children = item.map(child => visit(child, field));
      return copyLists.has(field) ? children.filter(child => child !== "") : children;
    }
    if (!item || typeof item !== "object") return item;
    return Object.fromEntries(Object.entries(item).map(([key, child]) => [key, visit(child, key)]));
  }
  return visit(value) as T;
});

export function conciseOfferNote(value = "") {
  if (/^(?:Exact named selection; compare current condition, seller, delivered total and return eligibility\. No live price or stock guarantee\.|Confirm the exact model and package, current condition, seller, delivered total and return terms; read the model-specific fit check above\.|Check live price and availability on Amazon\.|Confirm ASIN [A-Z0-9]{10}, seller, live price, and availability\.)$/.test(value)) return "";
  return conciseReaderCopy(value).replace(/\s*No live price or stock guarantee\./gi, "").trim();
}
