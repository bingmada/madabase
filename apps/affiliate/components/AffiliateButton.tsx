"use client";

import { ExternalLink } from "lucide-react";
import { useRef } from "react";
import { useAmazonCreatorsListing } from "./AmazonCreatorsListing";
import { useStickyCommerceDock } from "./useStickyCommerceDock";
import { trackClarityAffiliateClick } from "./ClarityAnalytics";
import { isQaVisit } from "../../../shared/analytics-traffic";
import { commerceDockModelLabel } from "@/lib/commerce-dock-labels";
import type { AffiliateOffer, AmazonMarketKey, MarketKey, Product, SiteKey } from "@/lib/types";

type AffiliateProductIdentity = Pick<Product, "slug" | "name" | "amazonTitle" | "asin" | "specs">;

export function AffiliateButton({
  site,
  product,
  offer,
  market,
  position,
  resolveCreatorsListing = true,
  firstViewport = false,
  sticky = firstViewport,
  stickyStartId,
  modelLabel,
  appearance,
}: {
  site: SiteKey;
  product: AffiliateProductIdentity;
  offer: AffiliateOffer;
  market?: MarketKey;
  position: string;
  resolveCreatorsListing?: boolean;
  firstViewport?: boolean;
  sticky?: boolean;
  stickyStartId?: string;
  modelLabel?: string;
  appearance?: "room" | "card";
}) {
  const amazonMarket: AmazonMarketKey = market ?? "us";
  const isAmazon = offer.merchant.toLowerCase().includes("amazon");
  const creatorsListingCandidate = useAmazonCreatorsListing(
    site,
    product.slug,
    amazonMarket,
    resolveCreatorsListing && Boolean(product.asin ?? product.specs.ASIN) && isAmazon,
  );
  const expectedAsin = (product.asin ?? product.specs.ASIN)?.trim().toUpperCase();
  const creatorsListing = creatorsListingCandidate
    && (amazonMarket !== "us" || creatorsListingCandidate.asin.trim().toUpperCase() === expectedAsin)
    ? creatorsListingCandidate
    : null;
  const href = creatorsListing?.detailPageUrl ?? offer.url;
  const networkUsListing = site === "network" && isAmazon && /^https:\/\/(?:www\.)?amazon\.com\//i.test(href);
  const amazonLabel = networkUsListing ? "Amazon US" : "Amazon";
  const merchantName = offer.merchant.replace(/\s+via\s+CJ$/i, "");
  const purchaseModel = modelLabel ?? (amazonMarket === "us" ? offer.purchaseModel : undefined);
  const visibleLabel = isAmazon && purchaseModel && !appearance
    ? `Check ${purchaseModel} on ${amazonLabel}`
    : appearance ? `Check price at ${isAmazon ? "Amazon US" : merchantName}` : isAmazon
    ? `Check current price & availability on ${amazonLabel}`
    : `Check current price & availability at ${merchantName}`;
  const purchaseLink = useRef<HTMLAnchorElement>(null);
  const showStickyDock = useStickyCommerceDock({ enabled: sticky, buttonRef: purchaseLink, startId: stickyStartId, scopeKey: `${site}:${product.slug}:${amazonMarket}:${position}` });
  const dockFullLabel = modelLabel ?? creatorsListing?.title ?? product.amazonTitle ?? product.name;
  const dockVisibleLabel = !creatorsListing || creatorsListing.asin.trim().toUpperCase() === expectedAsin
    ? commerceDockModelLabel(site, product) ?? dockFullLabel
    : dockFullLabel;

  function trackClick(clickPosition = position) {
    if (isQaVisit()) return;
    const eventId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    trackClarityAffiliateClick({
      site,
      market,
      productSlug: product.slug,
      merchant: offer.merchant,
      position: clickPosition,
    });

    void fetch("/api/affiliate-clicks", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        eventId,
        site,
        market: market ?? "us",
        productSlug: product.slug,
        merchant: offer.merchant,
        position: clickPosition,
        path: window.location.pathname,
      }),
      keepalive: true,
    }).catch(() => undefined);
  }

  const primaryButton = (
    <a
      ref={sticky ? purchaseLink : undefined}
      className={appearance ? `button-primary room-buy room-buy-${appearance}` : "button-primary"}
      data-commerce-product={product.slug}
      data-commerce-merchant={offer.merchant}
      data-commerce-position={position}
      href={href}
      target="_blank"
      rel="sponsored nofollow noopener noreferrer"
      aria-label={`${visibleLabel} for ${creatorsListing?.title ?? product.amazonTitle ?? product.name}`}
      data-affiliate-link-source={
        creatorsListing ? "amazon-creators-api" : isAmazon ? "verified-amazon-fallback" : "authorized-offer"
      }
      data-first-viewport-affiliate={firstViewport ? "true" : undefined}
      data-cta-intent={firstViewport ? "price-availability" : undefined}
      data-sticky-commerce-enabled={sticky ? "true" : undefined}
      data-sticky-commerce-start={sticky ? stickyStartId : undefined}
      onClick={() => trackClick()}
    >
      {visibleLabel}
      <ExternalLink aria-hidden="true" size={16} />
    </a>
  );

  return (
    <>
      <div className="inline-flex max-w-full flex-col items-start align-top">
        {primaryButton}
        <div data-commission-slot="true" />
        {networkUsListing ? <p className="mt-2 max-w-lg text-xs leading-5 text-[var(--muted)]" data-storefront-scope="us">US listing. Outside the US, confirm the destination, regional model and pack before buying.</p> : null}
      </div>
      {sticky && showStickyDock ? (
        <a
          aria-label={`Purchase option for ${dockFullLabel}`}
          className="fixed inset-x-3 z-40 rounded-lg border border-[var(--border)] bg-white/95 p-2.5 shadow-[0_10px_35px_rgba(15,23,42,0.24)] backdrop-blur transition hover:border-[var(--brand)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)] lg:inset-x-auto lg:right-6 lg:w-[22rem] lg:max-w-[calc(100vw-3rem)]"
          data-affiliate-link-source={
            creatorsListing ? "amazon-creators-api" : isAmazon ? "verified-amazon-fallback" : "authorized-offer"
          }
          data-cta-intent="price-availability"
          data-commerce-product={product.slug}
          data-commerce-merchant={offer.merchant}
          data-commerce-position={`${position}-sticky-bottom`}
          data-sticky-commerce-dock="responsive"
          href={href}
          onClick={() => trackClick(`${position}-sticky-bottom`)}
          rel="sponsored nofollow noopener noreferrer"
          style={{ bottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
          target="_blank"
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 break-words text-xs font-bold text-[var(--text)]" title={dockFullLabel}>
                {dockVisibleLabel}
              </p>
              <p className="mt-0.5 text-xs leading-5 text-[var(--muted)]">Current price &amp; availability</p>
            </div>
            <span className="button-primary shrink-0 px-3 py-2 text-xs">
              {isAmazon ? `${amazonLabel} price` : "Check price"}
              <ExternalLink aria-hidden="true" size={14} />
            </span>
          </div>
        </a>
      ) : null}
    </>
  );
}

export function AffiliateButtonGroup({
  site,
  product,
  market,
  position,
  limit = 2,
  firstViewport = false,
  sticky = firstViewport,
  stickyStartId,
}: {
  site: SiteKey;
  product: Product;
  market?: MarketKey;
  position: string;
  limit?: number;
  firstViewport?: boolean;
  sticky?: boolean;
  stickyStartId?: string;
}) {
  const offers = product.offers.slice(0, limit);
  if (offers.length === 0) return null;

  return (
    <>
      {offers.map((offer, index) => (
        <AffiliateButton key={offer.merchant} site={site} product={product} offer={offer} market={market} position={position} firstViewport={firstViewport} sticky={sticky && index === 0} stickyStartId={stickyStartId} />
      ))}
    </>
  );
}
