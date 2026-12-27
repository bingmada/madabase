import { ResearchLink } from "@/components/ResearchLink";
import Image from "next/image";
import { NetworkRegionalContent, RegionalProductReferencePanel } from "./NetworkRegional";
import { NetworkHome } from "./NetworkHome";
import { withConciseReaderCopy } from "@/lib/reader-copy";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Globe2, MapPin, ShieldCheck } from "lucide-react";
import { AffiliateButton, AffiliateButtonGroup } from "./AffiliateButton";
import { ComparisonStart } from "./ComparisonStart";
import { AmazonListingFreshness } from "./AmazonCreatorsListing";
import { JsonLd } from "./JsonLd";
import { GuideTaskPaths } from "./GuideTaskPaths";
import { GuideTaskAlternative } from "./GuideTaskAlternative";
import { GuideMerchant21Routes } from "./GuideMerchant21Routes";
import { GuideMerchant22Routes } from "./GuideMerchant22Routes";
import { taskGuidePaths } from "@/lib/task-guide-paths";
import {
  basePathForMarketPage,
  indexableLocalizedMarketPagesForSite,
  isIndexableLocalizedMarketPage,
  localizedMarketPages,
  localizedMarketPath,
  localizedMarketPathForBasePath,
  marketHomeCopy,
  type LocalizedMarketPage,
  type LocalizedMarketVariant,
} from "@/lib/market-content";
import { marketKeys, marketPath, markets, type MarketProfile } from "@/lib/markets";
import { absoluteUrl } from "@/lib/seo";
import type { SiteConfig } from "@/lib/sites";
import { findProduct, findRoundup } from "@/lib/content";
import { amazonAsinAffiliateUrl } from "@/lib/affiliate-tracking";
import { findCommerceProduct } from "@/lib/commerce-paths";
import { findAmazonOfferBlock, isBlockedAmazonSource } from "@/lib/amazon-offer-blocks";
import { buyerFacingBody, buyerFacingHeading } from "@/lib/conversion-copy";
import { editorialCategoryImageCaption, editorialImageAlt, isEditorialCategoryImage, editorialImageForDisplay } from "@/lib/editorial-image";

function marketEditionLinks(currentMarket: MarketProfile, basePath = "/") {
  return marketKeys.map((key) => {
    const market = markets[key];
    return {
      market,
      path: marketPath(market, basePath),
      current: market.key === currentMarket.key,
    };
  });
}

function marketRouteLabel(
  market: MarketProfile,
  route: LocalizedMarketPage["route"],
) {
  const labels = {
    gb: {
      reviews: "Product research",
      best: "Comparisons and shortlists",
      guides: "Buying guides",
      tools: "Tools and planners",
      categories: "Categories",
    },
    ca: {
      reviews: "Product research",
      best: "Comparisons and shortlists",
      guides: "Buying guides",
      tools: "Tools and planners",
      categories: "Categories",
    },
    de: {
      reviews: "Produktseiten",
      best: "Vergleiche und Auswahllisten",
      guides: "Kaufratgeber",
      tools: "Tools und Planer",
      categories: "Kategorien",
    },
    nl: {
      reviews: "Productpagina's",
      best: "Vergelijkingen en selecties",
      guides: "Koopgidsen",
      tools: "Tools en planners",
      categories: "Categorieën",
    },
  } as const;
  return labels[market.key][route];
}

export function MarketEditionNav({
  site,
  currentMarket,
  basePath = "/",
}: {
  site: SiteConfig;
  currentMarket: MarketProfile;
  basePath?: string;
}) {
  const page = localizedMarketPages.find(
    (item) => item.site === site.key && basePathForMarketPage(item) === basePath,
  );
  if (basePath !== "/" && (!page || !isIndexableLocalizedMarketPage(page))) {
    return (
      <nav className="mt-8 border-t border-[var(--border)] pt-6" aria-label="Original research">
        <Link className="button-secondary" href={basePath}>Read the original research in English</Link>
      </nav>
    );
  }
  return (
    <nav className="mt-8 border-t border-[var(--border)] pt-6" aria-label={`${site.name}: ${currentMarket.labels.otherEditions}`}>
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--muted)]">{currentMarket.labels.otherEditions}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {marketEditionLinks(currentMarket, basePath).map(({ market, path, current }) => (
          <Link
            aria-current={current ? "page" : undefined}
            className={current ? "button-primary" : "button-secondary"}
            href={path}
            hrefLang={market.hrefLang}
            key={market.key}
          >
            {current ? `${market.localName} · ${currentMarket.labels.currentEdition}` : market.localName}
          </Link>
        ))}
      </div>
    </nav>
  );
}

export function MarketHome({ site, market }: { site: SiteConfig; market: MarketProfile }) {
  if (site.key === "network" && (market.key === "gb" || market.key === "ca")) return <NetworkHome site={site} market={market} />;
  const copy = marketHomeCopy[market.key][site.key];
  if (!copy) return null;
  const indexablePages = indexableLocalizedMarketPagesForSite(site.key, market.key);
  const featured = indexablePages.slice(0, 6);
  const directory = (["reviews", "best", "guides", "tools", "categories"] as const)
    .map((route) => ({
      route,
      pages: indexablePages.filter((item) => item.page.route === route),
    }))
    .filter((group) => group.pages.length);
  const url = absoluteUrl(site, marketPath(market));

  return (
    <main lang={market.languageTag}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: copy.title,
          description: copy.dek,
          url,
          inLanguage: market.languageTag,
          contentLocation: { "@type": "Country", name: market.countryName },
          isPartOf: { "@type": "WebSite", name: site.name, url: site.domain },
          hasPart: indexablePages.map(({ page, variant }) => ({
            "@type": "Article",
            name: variant.title,
            url: absoluteUrl(site, localizedMarketPath(market, page)),
          })),
        }}
      />
      <section className="border-b border-[var(--border)] bg-[var(--brand-soft)]">
        <div className="shell py-14 sm:py-20">
          <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-[var(--brand-strong)]">
            <Globe2 aria-hidden="true" size={18} />
            <span>{copy.eyebrow}</span>
            <span aria-hidden="true">·</span>
            <span>{market.currency}</span>
          </div>
          <h1 className="mt-4 max-w-4xl text-4xl font-black leading-tight sm:text-5xl">{copy.title}</h1>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-[var(--muted)]">{copy.dek}</p>
          <p className="mt-5 max-w-3xl leading-8 text-[var(--text)]">{copy.intro}</p>
        </div>
      </section>
      <section className="section">
        <div className="shell grid gap-7 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div>
            <p className="eyebrow">{market.labels.featuredDecision}</p>
            <div className="mt-5 grid gap-5">
              {!featured.length ? <p className="panel p-6"><Link className="font-bold underline" href="/">Read the original English research library</Link></p> : null}
              {featured.map(({ page, variant }) => (
                <Link
                  className="panel block p-6 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow)]"
                  href={localizedMarketPath(market, page)}
                  hrefLang={market.hrefLang}
                  key={`${page.route}:${page.slug}`}
                >
                  <p className="text-xs font-bold uppercase text-[var(--muted)]">{site.name}</p>
                  <h2 className="mt-2 text-2xl font-bold">{variant.title}</h2>
                  <p className="mt-3 leading-7 text-[var(--muted)]">{variant.dek}</p>
                  <span className="mt-5 inline-flex items-center gap-2 font-bold text-[var(--brand-strong)]">
                    {market.labels.quickAnswer}
                    <ArrowRight aria-hidden="true" size={17} />
                  </span>
                </Link>
              ))}
            </div>
          </div>
          <aside className="panel h-fit p-6">
            <div className="flex items-center gap-2">
              <MapPin aria-hidden="true" className="text-[var(--brand)]" size={20} />
              <h2 className="text-xl font-bold">{market.labels.categories}</h2>
            </div>
            <ul className="mt-5 space-y-4">
              {copy.focus.map((item) => (
                <li className="flex gap-3 text-sm font-semibold leading-6 text-[var(--muted)]" key={item}>
                  <CheckCircle2 aria-hidden="true" className="mt-1 shrink-0 text-[var(--brand)]" size={16} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-6 rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-4 text-sm leading-6 text-[var(--muted)]">
              <ShieldCheck aria-hidden="true" className="mb-2 text-[var(--brand)]" size={20} />
              {market.labels.oneLink}
            </div>
          </aside>
        </div>
        <div className="shell mt-12">
          <div className="grid gap-6 md:grid-cols-2">
            {directory.map((group) => (
              <section className="panel p-6" key={group.route}>
                <h2 className="text-2xl font-bold">
                  {marketRouteLabel(market, group.route)}
                </h2>
                <ul className="mt-5 space-y-3">
                  {group.pages.map(({ page, variant }) => (
                    <li key={`${page.route}:${page.slug}`}>
                      <Link
                        className="font-bold leading-6 text-[var(--brand-strong)] hover:underline"
                        href={localizedMarketPath(market, page)}
                        hrefLang={market.hrefLang}
                      >
                        {variant.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </section>
      <section className="section bg-white">
        <div className="shell">
          <MarketEditionNav site={site} currentMarket={market} />
        </div>
      </section>
    </main>
  );
}

export function BaseMarketEditionLinks({ site, basePath }: { site: SiteConfig; basePath: string }) {
  const page = localizedMarketPages.find(
    (item) => item.site === site.key && basePathForMarketPage(item) === basePath,
  );
  if (!page || !isIndexableLocalizedMarketPage(page)) return null;

  return (
    <nav className="not-prose mt-7 rounded-md border border-[var(--border)] bg-white p-5" aria-label={`${site.name}: country editions`}>
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--muted)]">Country editions</p>
      <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
        Open the buying checks for your local model, power, bundle, seller, delivery, warranty and returns.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {marketKeys.map((key) => {
          const market = markets[key];
          return (
            <Link className="button-secondary" href={localizedMarketPath(market, page)} hrefLang={market.hrefLang} key={market.key}>
              {market.localName}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

function marketFactRows(
  market: MarketProfile,
  displayName: string,
  asin: string | undefined,
) {
  if (market.key === "de") {
    return [
      ["Produkt", displayName],
      ["ASIN der US-Recherche", asin ? `${asin} · kein bestätigtes lokales Kaufmodell` : "Kein regionales Kaufmodell bestätigt"],
      ["Länderausgabe", market.localName],
      ["Vergleichswährung", market.currency],
      ["Amazon-Weiterleitung", "US Associates / OneLink; keine Bestätigung desselben lokalen Modells"],
      ["Quellenumfang", "Benannte Quellen und ihre Modell- und Geltungsgrenzen unten beachten"],
    ];
  }
  if (market.key === "nl") {
    return [
      ["Product", displayName],
      ["ASIN van het Amerikaanse onderzoek", asin ? `${asin} · geen bevestigd lokaal koopmodel` : "Geen lokaal koopmodel bevestigd"],
      ["Landedities", market.localName],
      ["Vergelijkingsvaluta", market.currency],
      ["Amazon-doorsturen", "US Associates / OneLink; geen bevestiging van hetzelfde lokale model"],
      ["Bronbereik", "Zie de genoemde bronnen en hun model- en toepassingsgrenzen hieronder"],
    ];
  }
  return [
    ["Product", displayName],
    ["US research ASIN", asin ? `${asin} · not a verified local purchase identity` : "No local purchase identity verified"],
    ["Country edition", market.localName],
    ["Currency to compare", market.currency],
    ["Amazon routing", "US Associates / OneLink; not confirmation of an equivalent local model"],
    ["Source coverage", "See the named references and their model and scope notes below"],
  ];
}

function dateModified(value: string) {
  const parsed = new Date(`${value} 00:00:00 UTC`);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

export function LocalizedMarketContent({
  site,
  market,
  page,
  variant: sourceVariant,
}: {
  site: SiteConfig;
  market: MarketProfile;
  page: LocalizedMarketPage;
  variant: LocalizedMarketVariant;
}) {
  const variant = withConciseReaderCopy(sourceVariant);
  const networkContent = site.key === "network" ? <NetworkRegionalContent site={site} market={market} page={page} variant={variant} /> : null;
  if (networkContent) return networkContent;
  const networkComparison = site.key === "network" && page.route === "best"
    && ["deco-be25-vs-be63", "best-mesh-wifi-for-2-5gbps-internet"].includes(page.slug)
    ? findRoundup(site.key, page.slug) : undefined;
  if (networkComparison) {
    const picks = networkComparison.productSlugs.flatMap(slug => {
      const product = findProduct(site.key, slug);
      return product ? [product] : [];
    });
    return <main className="section" lang="en" data-network-regional-comparison="true">
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "Article",
        headline: networkComparison.title,
        description: networkComparison.dek,
        url: absoluteUrl(site, localizedMarketPath(market, page)),
        inLanguage: "en", dateModified: dateModified(networkComparison.updatedAt ?? page.updatedAt),
        author: { "@type": "Organization", name: `${site.name} editorial desk`, url: absoluteUrl(site, "/about") },
        citation: (page.sourceLinks ?? []).filter(source => !isBlockedAmazonSource(site.key, source.url)).map(source => source.url),
      }} />
      <div className="shell max-w-5xl">
        <p className="eyebrow">{market.labels.edition} · {site.name}</p>
        <h1 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">{networkComparison.title}</h1>
        <p className="mt-4 rounded-md border border-[var(--border)] bg-white p-4 text-sm leading-6" data-regional-model-scope="true">The comparison below uses US model and pack references. For {market.countryName}, confirm the regional model, wireless bands, power supply and node count. Amazon may redirect a US link; that does not verify an equivalent local product, warranty or offer.</p>
        <ComparisonStart site={site} roundup={networkComparison} picks={picks} market={market.key} />
        <section className="panel mt-6 p-5" id="comparison-sources">
          <h2 className="text-xl font-bold">Sources and next checks</h2>
          <p className="mt-3 text-sm leading-6">Keep a working system when coverage and the required ports already meet the job.</p>
          <Link className="mt-3 block font-bold underline" href="/tools/mesh-node-and-backhaul-planner">Plan node placement and backhaul (English)</Link>
          <Link className="mt-3 block font-bold underline" href={basePathForMarketPage(page)}>Read the full US comparison and its sources</Link>
          <ul className="mt-4 space-y-2 text-sm">{(page.sourceLinks ?? []).filter(source => !isBlockedAmazonSource(site.key, source.url)).map(source => <li key={source.url}><ResearchLink className="underline" href={source.url} target="_blank" rel="noopener noreferrer">{source.name}</ResearchLink></li>)}</ul>
        </section>
        <MarketEditionNav site={site} currentMarket={market} basePath={basePathForMarketPage(page)} />
      </div>
    </main>;
  }
  const usProviderGuide = site.key === "network" && page.route === "guides" && page.slug === "xfinity-gateway-bridge-mode-vs-own-router-guide";
  const product = page.primaryProductSlug
    ? findProduct(site.key, page.primaryProductSlug)
    : undefined;
  const regionalProductReference = Boolean(product);
  const taskPaths = page.route === "guides" ? taskGuidePaths(site.key, page.slug) : undefined;
  const modelCheckerHandoff = site.key === "homeoffice" && page.route === "guides"
    && ["thinkcentre-m720q-upgrade-compatibility-guide", "thinkcentre-m920q-upgrade-compatibility-guide", "thinkcentre-m920x-upgrade-compatibility-guide"].includes(page.slug);
  const commerceProduct = taskPaths || page.commercePausedReason ? undefined : page.commerceProductSlug
    ? findCommerceProduct(site.key, page.commerceProductSlug)
    : product;
  const productOfferBlock = !commerceProduct?.offers.length && product ? findAmazonOfferBlock(product) : undefined;
  const commercePausedReason = page.commercePausedReason ?? (productOfferBlock
    ? `Purchase path reviewed ${productOfferBlock.checkedAt}: ${productOfferBlock.reason}`
    : product && !commerceProduct?.offers.length && !page.commerceFamilyAsin
      ? "No verified purchase offer is available for this product. Check the named manufacturer's current configuration and buying terms before ordering."
      : undefined);
  const commerceIsAlternative = Boolean(product && commerceProduct && product.slug !== commerceProduct.slug);
  const displayName = product?.amazonTitle ?? product?.name ?? page.sourceTitle ?? page.slug;
  const sourceImage = page.image
    ?? (page.route === "guides" ? undefined : product?.amazonImage ?? product?.image ?? site.heroImage);
  const displayImage = sourceImage ? editorialImageForDisplay(sourceImage) : undefined;
  const displayImageAlt = page.imageAlt ?? product?.imageAlt ?? displayName;
  const editorialDiagram = Boolean(displayImage?.endsWith(".svg") && displayImageAlt.startsWith("Editorial "));
  const marketProduct = commerceProduct
    ? {
        ...commerceProduct,
        offers: commerceProduct.offers.map((offer) => ({
          ...offer,
          label: market.labels.cta,
          priceNote: market.labels.oneLink,
        })),
      }
    : undefined;
  const commerceFamilyIdentity = page.commerceFamilyAsin && page.commerceFamilyTitle && page.commerceFamilyProductSlug
    ? {
        slug: page.commerceFamilyProductSlug,
        name: page.commerceFamilyTitle,
        amazonTitle: page.commerceFamilyTitle,
        asin: page.commerceFamilyAsin,
        specs: { ASIN: page.commerceFamilyAsin },
      }
    : undefined;
  const commerceFamilyOffer = page.commerceFamilyAsin
    ? {
        merchant: "Amazon US",
        url: amazonAsinAffiliateUrl(site.key, page.commerceFamilyAsin),
        label: market.labels.cta,
        priceNote: market.labels.oneLink,
      }
    : undefined;
  const familyDecision = !commercePausedReason
    && page.decisionPurchase?.asin === commerceFamilyIdentity?.asin
    ? page.decisionPurchase
    : undefined;
  const basePath = basePathForMarketPage(page);
  const localizedPath = localizedMarketPath(market, page);
  const pageUrl = absoluteUrl(site, localizedPath);
  const sourceLinks = page.sourceLinks ?? product?.sources ?? [];
  const facts = usProviderGuide ? [["Service", "Xfinity in the United States"], ["Scope", "Provider approval and plan terms are specific to the actual service address"]] : marketFactRows(
    market,
    displayName,
    product?.asin ?? product?.specs.ASIN,
  );

  return (
    <main className="section" lang={usProviderGuide ? "en" : market.languageTag}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: variant.title,
          description: variant.dek,
          url: pageUrl,
          mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
          inLanguage: market.languageTag,
          contentLocation: { "@type": "Country", name: market.countryName },
          dateModified: dateModified(page.updatedAt),
          image: displayImage ? absoluteUrl(site, displayImage) : undefined,
          about: product
            ? {
                "@type": "Thing",
                name: displayName,
                url: absoluteUrl(site, `/reviews/${product.slug}`),
              }
            : {
                "@type": page.route === "tools" ? "SoftwareApplication" : "Thing",
                name: displayName,
              },
          citation: sourceLinks.filter((source) => !isBlockedAmazonSource(site.key, source.url)).map((source) => source.url),
          author: {
            "@type": "Organization",
            name: `${site.name} editorial desk`,
            url: absoluteUrl(site, "/about"),
          },
          publisher: { "@type": "Organization", name: site.name, url: site.domain },
        }}
      />
      <div className="shell max-w-5xl">
        <nav className="flex flex-wrap items-center gap-2 text-sm font-bold text-[var(--brand-strong)]" aria-label="Breadcrumb">
          <Link href={marketPath(market)} hrefLang={market.hrefLang}>{market.labels.marketHome}</Link>
          <span aria-hidden="true">/</span>
          <span>{market.labels.edition}</span>
        </nav>
        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <article className="min-w-0">
            <p className="eyebrow">{market.labels.edition} · {site.name}</p>
            <h1 className="mt-3 text-4xl font-black leading-tight">{variant.title}</h1>
            {commercePausedReason && regionalProductReference ? (
              <RegionalProductReferencePanel market={market} basePath={basePath} referenceName={displayName} slug={page.slug} paused />
            ) : commercePausedReason ? (
              <section className="mt-4 rounded-md border border-[var(--border)] bg-white p-4" aria-label="Exact retailer link paused" data-first-viewport-commerce="true" data-commerce-paused="true">
                <p className="eyebrow">Exact retailer link paused</p>
                <p className="mt-2 text-sm leading-5">{page.commerceFamilyTitle}</p>
                <p className="mt-2 text-sm leading-5 text-[var(--muted)]">{commercePausedReason}</p>
              </section>
            ) : !familyDecision && ((marketProduct && marketProduct.offers.length) || (commerceFamilyIdentity && commerceFamilyOffer)) ? (
              <section className="mt-4 rounded-md border border-[var(--border)] bg-white p-4 sm:mt-5" aria-label="First-screen retailer option" data-first-viewport-commerce="true">
                {regionalProductReference ? <RegionalProductReferencePanel market={market} basePath={basePath} referenceName={commerceProduct?.amazonTitle ?? commerceProduct?.name ?? displayName} slug={page.slug} framed={false} /> : null}
                <p className="eyebrow">{commerceIsAlternative ? "Different product · separate buying option" : market.labels.quickAnswer}</p>
                <p className="mt-2 text-sm font-semibold leading-5 text-[var(--muted)]">
                  {commerceFamilyIdentity?.amazonTitle ?? (commerceIsAlternative ? `This button is for ${commerceProduct?.amazonTitle ?? commerceProduct?.name}, not the original item.` : commerceProduct?.amazonTitle ?? commerceProduct?.name)}
                </p>
                {marketProduct?.purchaseCheck ? <p className="mt-2 text-sm leading-6 text-[var(--muted)]" lang="en" data-review-purchase-check="true">{marketProduct.purchaseCheck}</p> : null}
                <div className="mt-3">
                  {commerceFamilyIdentity && commerceFamilyOffer ? (
                    <AffiliateButton site={site.key} product={commerceFamilyIdentity} offer={commerceFamilyOffer} market={market.key} position={`market-${market.key}-first-viewport-family`} resolveCreatorsListing={false} firstViewport />
                  ) : marketProduct ? (
                    <AffiliateButtonGroup site={site.key} product={marketProduct} market={market.key} position={`market-${market.key}-first-viewport`} limit={1} firstViewport sticky={page.route !== "categories"} />
                  ) : null}
                </div>
              </section>
            ) : null}
            <p className="mt-5 text-lg leading-8 text-[var(--muted)]">{variant.dek}</p>
            <p className="mt-4 text-sm font-semibold text-[var(--muted)]">{market.labels.updated} {page.updatedAt}</p>
            <section className="mt-8 rounded-md border border-[var(--brand)] bg-[var(--brand-soft)] p-6">
              <p className="eyebrow">{usProviderGuide ? "Decision for US service" : variant.answerLanguage === "en" ? (market.key === "de" ? "Fachentscheidung aus der englischen Recherche" : "Inhoudelijk advies uit het Engelse onderzoek") : market.labels.quickAnswer}</p>
              <p className="mt-3 text-lg font-bold leading-8" lang={variant.answerLanguage}>{variant.quickAnswer}</p>
              {commerceProduct ? (
                <AmazonListingFreshness
                  site={site.key}
                  productSlug={commerceProduct.slug}
                  market={market.key}
                />
              ) : null}
            </section>
            {taskPaths ? <GuideTaskPaths site={site.key} slug={page.slug} market={market} /> : null}
            {modelCheckerHandoff ? <aside className="mt-6 rounded-md border border-[var(--border)] bg-white p-5" lang="en" aria-label="Model-specific parts checker" data-guide-task-paths="true">
              <h2 className="text-xl font-bold">Check this exact ThinkCentre before choosing parts</h2>
              <p className="mt-3 text-sm leading-6">Use the matching model checker to identify the machine, intended upgrade and documented parts requirements. A similar case or a different ThinkCentre generation does not establish memory, storage or power compatibility.</p>
              <Link className="mt-3 inline-block font-bold underline underline-offset-4" href={`${basePath}#compatibility-checker`}>Open this model’s setup checker (English)</Link>
              <p className="mt-4 text-sm leading-6 text-[var(--muted)]">Keep suitable existing parts. Unknown machine type, received revision, connector or required kit remains unknown; the checker does not require a purchase and does not verify a regional offer.</p>
            </aside> : null}
            {page.route === "guides" ? (
              <div lang="en" data-market-existing-task-options="true">
                <GuideTaskAlternative site={site.key} slug={page.slug} market={market.key} />
                <GuideMerchant21Routes site={site.key} slug={page.slug} market={market.key} />
                <GuideMerchant22Routes site={site.key} slug={page.slug} />
              </div>
            ) : null}
            {familyDecision && commerceFamilyIdentity && commerceFamilyOffer ? (
              <aside className="mt-4 rounded-md border border-[var(--border)] bg-white p-5" aria-label={`Next step for ${familyDecision.model}`} data-guide-decision-purchase="true">
                {regionalProductReference ? <RegionalProductReferencePanel market={market} basePath={basePath} referenceName={commerceFamilyIdentity.amazonTitle} slug={page.slug} framed={false} /> : null}
                <h2 className="text-lg font-bold">When {familyDecision.model} fits</h2>
                <p className="mt-2 text-sm leading-6">{familyDecision.qualifies}</p>
                <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{familyDecision.stop}</p>
                <div className="mt-3">
                  <AffiliateButton site={site.key} product={commerceFamilyIdentity} offer={commerceFamilyOffer} market={market.key} modelLabel={familyDecision.model} position={`market-${market.key}-decision-exact-model`} resolveCreatorsListing={false} sticky />
                </div>
                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{familyDecision.keep}</p>
              </aside>
            ) : null}
            <div className="prose-lite mt-9">
              {variant.sections.map((section) => (
                <section key={section.heading}>
                  <h2>{buyerFacingHeading(section.heading)}</h2>
                  <p>{buyerFacingBody(section.body)}</p>
                </section>
              ))}
            </div>
            <section className="panel mt-9 p-6">
              <h2 className="text-2xl font-bold">{usProviderGuide ? "Check the actual service before buying" : market.labels.buyerChecks}</h2>
              <p className="mt-3 leading-7 text-[var(--muted)]">{usProviderGuide ? "Xfinity device approval concerns US service. A different provider needs its own instructions and approved-device checks." : market.labels.buyerChecksIntro}</p>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {variant.checkoutChecks.map((check) => (
                  <li className="rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-4 text-sm font-semibold leading-6" key={check}>
                    {check}
                  </li>
                ))}
              </ul>
            </section>
            <section className="panel mt-9 p-6">
              <h2 className="text-2xl font-bold">{market.labels.evidence}</h2>
              <p className="mt-3 leading-7 text-[var(--muted)]">{usProviderGuide ? "The source below documents Xfinity gateway behaviour. It does not verify another provider or recommend a local modem." : market.labels.evidenceIntro}</p>
              <dl className="mt-5 divide-y divide-[var(--border)]">
                {facts.map(([label, value]) => (
                  <div className="grid gap-2 py-3 text-sm sm:grid-cols-[160px_1fr]" key={label}>
                    <dt className="font-semibold text-[var(--muted)]">{label}</dt>
                    <dd className="break-words font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
              {sourceLinks.length ? (
                <ul className="mt-5 space-y-3">
                  {sourceLinks.slice(0, 6).map((source) => (
                    <li key={source.url}>
                      <>{isBlockedAmazonSource(site.key, source.url) || (commercePausedReason && regionalProductReference && /^https:\/\/(?:[a-z0-9-]+\.)?amazon\.[a-z.]+\//i.test(source.url)) ? (
                        <span className="font-bold" data-source-link-paused="true">{source.name}</span>
                      ) : (
                        <ResearchLink className="font-bold text-[var(--brand-strong)] hover:underline" href={source.url} rel="noopener noreferrer" target="_blank">{source.name}</ResearchLink>
                      )}
                      {source.note ? <p className="mt-1 text-sm leading-6 text-[var(--muted)]">{source.note}</p> : null}</>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
            <section className="panel mt-9 p-6">
              <h2 className="text-2xl font-bold">{usProviderGuide ? "US research and planning references" : market.labels.related}</h2>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {page.relatedPaths.map((related) => {
                  const relatedMarketPath = localizedMarketPathForBasePath(
                    market,
                    site.key,
                    related.path,
                  );
                  return (
                    <Link
                      className="rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-4 font-bold hover:text-[var(--brand-strong)]"
                      href={relatedMarketPath ?? related.path}
                      hrefLang={relatedMarketPath ? market.hrefLang : "en-US"}
                      key={related.path}
                    >
                      {related.label}
                    </Link>
                  );
                })}
                <Link className="rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-4 font-bold hover:text-[var(--brand-strong)]" href={basePath} hrefLang="en-US">
                  {market.labels.originalEdition}
                </Link>
              </div>
            </section>
            <MarketEditionNav site={site} currentMarket={market} basePath={basePath} />
          </article>
          <aside className="h-fit lg:sticky lg:top-24">
            {displayImage ? <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-[var(--surface-muted)]">
              <Image className={editorialDiagram ? "object-contain" : "object-cover"} src={displayImage} alt={editorialImageAlt(displayImage, displayImageAlt)} fill priority sizes="(min-width: 1024px) 340px, 100vw" />
            </div> : null}
            {displayImage && isEditorialCategoryImage(displayImage) ? <p className="mt-2 text-xs leading-5 text-[var(--muted)]">{editorialCategoryImageCaption}</p> : null}
            {editorialDiagram ? <p className="mt-2 text-xs leading-5 text-[var(--muted)]">Editorial decision diagram; not a product photograph.</p> : null}
            {!usProviderGuide && !regionalProductReference ? <div className="panel mt-5 p-5 text-sm leading-6 text-[var(--muted)]">
              <strong className="text-[var(--text)]">{market.amazonStore}:</strong> {market.labels.oneLink}
            </div> : null}
          </aside>
        </div>
      </div>
    </main>
  );
}
