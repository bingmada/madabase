import { ArrowUpRight } from "lucide-react";
import type { Choice } from "./model";

export function BrandLink({ choice, showMaker }: { choice: Choice; showMaker?: boolean }) {
  return <a className="su-buy" href={choice.url} target="_blank" rel="noopener noreferrer"
    aria-label={choice.name + " at " + choice.maker + " (opens in a new tab)"}>
    {showMaker ? "View at " + choice.maker : choice.name} <ArrowUpRight size={16} aria-hidden="true" />
  </a>;
}
