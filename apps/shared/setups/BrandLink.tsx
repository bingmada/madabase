"use client";

import { analyticsExcluded, trackShopping } from "../../../shared/shopping-analytics";
import { journeyHosts } from "../../../shared/shopping-events";
import { ArrowUpRight } from "lucide-react";
import type { Choice } from "./model";

export function Disclosure() {
  return <small className="su-disclosure">As an Amazon Associate I earn from qualifying purchases.</small>;
}

export function BrandLink({ choice, position }: {
  choice: Pick<Choice, "url" | "name" | "asin">;
  position: "project" | "entry" | "search" | "finder" | "guide";
}) {
  const slug = "setup-" + choice.asin.toLowerCase();
  const slot = "setup-" + position;
  function record() {
    if (analyticsExcluded()) return;
    const site = Object.keys(journeyHosts).find(key => journeyHosts[key] === location.hostname);
    if (site === "main") {
      trackShopping("affiliate_click", slot, slug);
    } else if (site) {
      // CommerceAnalytics already records the subsite event. Mirror only the legacy click.
      void fetch("/api/affiliate-clicks", {
        method: "POST", keepalive: true, headers: {"content-type":"application/json"},
        body: JSON.stringify({eventId: crypto.randomUUID(), site, market: "us",
          productSlug: slug, merchant: "Amazon US", position: slot, path: location.pathname}),
      }).catch(() => undefined);
    }
  }
  return <a className="su-buy" onClick={event => { if (event.isTrusted) record(); }} href={choice.url} target="_blank" rel="sponsored nofollow noopener noreferrer"
    data-commerce-product={slug} data-commerce-merchant="Amazon US"
    data-commerce-position={slot}
    aria-label={choice.name + " on Amazon (affiliate link, opens in a new tab)"}>
    <span>{position === "project" ? "View on Amazon" : choice.name}
      <small className="su-paid">{position === "project" ? "Paid link" : "Amazon · Paid link"}</small>
    </span><ArrowUpRight size={16} aria-hidden="true" />
  </a>;
}
