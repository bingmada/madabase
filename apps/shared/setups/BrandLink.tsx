import { ArrowUpRight } from "lucide-react";
import type { Choice } from "./model";

export function Disclosure() {
  return <small className="su-disclosure">As an Amazon Associate I earn from qualifying purchases.</small>;
}

export function BrandLink({ choice, position }: {
  choice: Pick<Choice, "url" | "name" | "asin">;
  position: "project" | "entry" | "search" | "finder" | "guide";
}) {
  return <a className="su-buy" href={choice.url} target="_blank" rel="sponsored nofollow noopener"
    data-commerce-product={"setup-" + choice.asin.toLowerCase()} data-commerce-merchant="Amazon US"
    data-commerce-position={"setup-" + position}
    aria-label={choice.name + " on Amazon (affiliate link, opens in a new tab)"}>
    {position === "project" ? "View on Amazon" : choice.name} <ArrowUpRight size={16} aria-hidden="true" />
  </a>;
}
