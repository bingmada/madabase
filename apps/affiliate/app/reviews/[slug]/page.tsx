import { HatchControls } from "@/components/ToolEntry";
import { FitNotes } from "@/components/FitNotes";
import { ResearchLink } from "@/components/ResearchLink";
import { articleRevision } from "@/lib/topic-guides";
import { PracticalCheck } from "@/components/PracticalCheck";
import { FieldNotes } from "@/components/FieldNotes";
import { ModelScene } from "@/components/ModelScene";
import { BottleLoadWorksheet } from "@/components/PurchaseWorksheet";
import { conciseOfferNote } from "@/lib/reader-copy";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AffiliateButton } from "@/components/AffiliateButton";
import { AmazonListingFreshness } from "@/components/AmazonCreatorsListing";
import { JsonLd } from "@/components/JsonLd";
import { ProductSidebar } from "@/components/ProductSidebar";
import { BaseMarketEditionLinks } from "@/components/MarketExperience";
import { SearchOpportunityBacklinks, SearchOpportunityBlock } from "@/components/SearchOpportunityBlock";
import { findProduct, siteGuides, siteRoundups } from "@/lib/content";
import { reviewCommerceProduct } from "@/lib/commerce-paths";
import { buyerFacingBody, buyerFacingHeading, buyerFacingSummary } from "@/lib/conversion-copy";
import { findAmazonOfferBlock } from "@/lib/amazon-offer-blocks";
import { productEvidencePresentation } from "@/lib/evidence";
import { editorialCategoryImageCaption, editorialImageAlt, isEditorialCategoryImage, editorialImageForDisplay } from "@/lib/editorial-image";
import { effectiveContentUpdatedAt, findSearchOpportunity, reviewedSearchDescription, searchOpportunityMetaDescription } from "@/lib/search-opportunities";
import { breadcrumbSchema, pageMetadata, productNotesSchema, productPageTitle } from "@/lib/seo";
import { getCurrentSite } from "@/lib/sites";
import type { Product } from "@/lib/types";
import { NetworkReview } from "@/components/NetworkContent";
import { productSpecificationEntriesForDisplay, safeProductListingReference } from "@/lib/product-listing-display";

function siteContext(siteKey: string) {
  if (siteKey === "pet") return "pet-care routine";
  if (siteKey === "baby") return "baby-care routine";
  if (siteKey === "network") return "home-network setup";
  if (siteKey === "smarthome") return "smart-home setup";
  return "home-office setup";
}

function beforeYouBuyChecks(siteKey: string) {
  if (siteKey === "pet") {
    return [
      "Confirm size, food or filter compatibility, cleaning steps, and recurring replacement costs.",
      "Check the exact retailer listing, seller, return window, and current model before ordering.",
      "Treat feeding, monitoring, odor, and air-quality products as support for daily care—not substitutes for it.",
    ];
  }
  if (siteKey === "baby") {
    return [
      "Read the current manufacturer instructions and confirm every age, weight, position, and safe-use limit.",
      "Check the exact retailer listing, seller, included accessories, return window, and current model before ordering.",
      "Make sure the product fits the family's real cleaning, storage, charging, and travel routine.",
    ];
  }
  if (siteKey === "network") {
    return [
      "Confirm the exact hardware version, pack quantity, port speeds, regional model, and current firmware support.",
      "Check the retailer listing, seller, return window, and whether subscriptions change any advertised feature.",
      "Map placement, Ethernet backhaul, client support, and the actual internet bottleneck before upgrading.",
    ];
  }
  if (siteKey === "smarthome") {
    return [
      "Confirm the exact model, region, wiring or door fit, required hub, and supported ecosystem before ordering.",
      "Check the retailer listing, seller, bundle contents, return window, and subscription boundaries.",
      "Keep a dependable local fallback for entry, climate, cameras, and essential automations.",
    ];
  }
  return [
    "Measure the room, desk edge, chair path, monitor position, cable travel, and outlet location before ordering.",
    "Confirm the exact retailer listing, seller, configuration, dimensions, return window, and warranty path.",
    "For body- or equipment-fit products, keep the packaging until the complete workstation has been tested.",
  ];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const site = await getCurrentSite();
  const { slug } = await params;
  const product = findProduct(site.key, slug);
  if (!product) return {};
  const searchOpportunity = findSearchOpportunity(site.key, "product", slug);
  return pageMetadata(site, `/reviews/${slug}`, productPageTitle(product), reviewedSearchDescription(site.key, "product", slug) ?? searchOpportunityMetaDescription(searchOpportunity, product.summary), product.amazonImage ?? product.image);
}

export default async function ReviewPage({ params }: { params: Promise<{ slug: string }> }) {
  const site = await getCurrentSite();
  const { slug } = await params;
  const original = findProduct(site.key, slug);
  if (!original) notFound();
  const product = articleRevision("reviews", original);
  if (site.key === "network") return <NetworkReview site={site} product={product} />;
  const offerBlock = findAmazonOfferBlock(product);
  const searchOpportunity = findSearchOpportunity(site.key, "product", slug);
  const effectiveUpdatedAt = effectiveContentUpdatedAt(product.updatedAt, searchOpportunity?.updatedAt);
  const effectiveProduct = effectiveUpdatedAt === product.updatedAt ? product : { ...product, updatedAt: effectiveUpdatedAt };
  const displayName = product.amazonTitle ?? product.name;
  const pageTitle = productPageTitle(product);
  const displayImage = editorialImageForDisplay(product.amazonImage ?? product.image);
  const displayImageAlt = editorialImageAlt(displayImage, product.imageAlt ?? displayName);
  const contextArtwork = displayImageAlt === "Editorial context image; not a photograph of the named product";
  const editorialDiagram = displayImage.endsWith(".svg") && product.imageAlt?.startsWith("Editorial ");
  const asin = product.asin ?? product.specs.ASIN;
  const compatibilityChecks = product.evidence.slice(0, 5);
  const category = site.categories.find((item) => item.slug === product.category);
  const comparisonProducts = (product.compareSlugs ?? [])
    .map((comparisonSlug) => findProduct(site.key, comparisonSlug))
    .filter((comparison): comparison is Product => Boolean(comparison));
  const relatedRoundups = siteRoundups(site.key)
    .filter((roundup) => roundup.productSlugs.includes(product.slug))
    .slice(0, 6);
  const relatedGuides = siteGuides(site.key)
    .filter((guide) => guide.relatedProducts?.includes(product.slug))
    .slice(0, 6);

  const context = siteContext(site.key);
  const primaryOffers = product.offers.slice(0, 2);
  const commerceProduct = reviewCommerceProduct(site.key, product);
  const commerceOffer = commerceProduct?.offers[0];
  const commerceIsAlternative = Boolean(commerceProduct && commerceProduct.slug !== product.slug);
  const mobileDecision = !commerceIsAlternative && commerceOffer ? product.mobileDecision : undefined;
  const externalTests = product.externalTests ?? [];
  const evidencePresentation = productEvidencePresentation(product);
  const officialSpecRows = productSpecificationEntriesForDisplay(product)
    .filter(([key, value]) => key !== "Link status" && Boolean(value))
    .slice(0, 8);
  const identityCandidateSpecs = productSpecificationEntriesForDisplay(product).filter(([key, value]) => Boolean(value)
    && !/^(?:ASIN|Link status|Rejected historical identifier|Retailer listing anchor|Product type|Model(?: number| identifier| family)?|Manufacturer part number|UPC|EAN|Item model number|Historical offer identity|Selected (?:identity|listing|offer)|Offer(?: date| identity| status)?|Listing(?: identity| model)?|Market|Region)$/i.test(key));
  const isTechnicalSpec = ([key]: [string, string]) => /capacity|dimension|voltage|power|footprint|height|width|depth|belt|speed|load|network|radio|protocol|port|range|compatib|sensor|battery/i.test(key);
  const identitySpecRows = [
    ...identityCandidateSpecs.filter(isTechnicalSpec),
    ...identityCandidateSpecs.filter((row) => !isTechnicalSpec(row)),
  ].slice(0, 2);
  const comparisonRows = [product, ...comparisonProducts].slice(0, 4);
  const referenceOnly = product.referenceOnly === true;
  const purchaseChecks = referenceOnly ? [
    "Match the exact model and regional appliance label to its supplied instructions.",
    "Allow for the complete load, water supply, drain route and lid opening.",
    "Confirm permitted washing and heat exposure for each bottle or pump part.",
  ] : beforeYouBuyChecks(site.key);

  return (
    <main className="section">
      <JsonLd
        data={breadcrumbSchema(site, [
          { name: "Home", path: "/" },
          ...(category ? [{ name: category.name, path: `/categories/${category.slug}` }] : []),
          { name: product.name, path: `/reviews/${slug}` },
        ])}
      />
      <JsonLd data={productNotesSchema(site, effectiveProduct)} />
      <div className="shell">
        <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
          <article className="min-w-0">
            <div className={editorialDiagram ? "space-y-7" : "grid gap-7 md:grid-cols-[minmax(0,1fr)_minmax(250px,0.78fr)] md:items-start"}>
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <p className="eyebrow">{product.brand}</p>
                  {category ? (
                    <Link className="text-xs font-bold uppercase text-[var(--brand-strong)] hover:underline" href={`/categories/${category.slug}`}>
                      {category.name}
                    </Link>
                  ) : null}
                </div>
                <h1 className={`mt-3 font-black leading-tight ${mobileDecision ? "text-3xl sm:text-4xl" : "text-4xl"}`}>{pageTitle}</h1>
                {site.key==="baby" && slug==="hatch-rest-sound-machine" && <><HatchControls/><a className="mt-3 inline-block font-bold underline" href="#example-title">Already own a Hatch? Find the controls for your model ↓</a></>}
                {site.key==="smarthome" && ["tapo-p110m-energy-monitoring-smart-plug","tapo-p125m-matter-smart-plug"].includes(product.slug) && <Link className="mt-3 block font-bold underline" href="/guides/tapo-p125m-vs-p110m">Compare both Tapo Matter plugs →</Link>}
                {commerceProduct && commerceOffer ? (
                  <div className="mt-4 rounded-md border border-[var(--border)] bg-white p-4" aria-label="First-screen retailer option" data-first-viewport-commerce="true">
                    {mobileDecision ? (
                      <dl className="space-y-3 text-sm leading-5 md:hidden" aria-label="Mobile decision summary">
                        <div><dt className="font-bold">Best for</dt><dd className="mt-1 text-[var(--muted)]">{mobileDecision.fit}</dd></div>
                        <div><dt className="font-bold">Check first</dt><dd className="mt-1 text-[var(--muted)]">{mobileDecision.check}</dd></div>
                        <div><dt className="font-bold">Model</dt><dd className="mt-1 text-[var(--muted)]">{mobileDecision.model}</dd></div>
                      </dl>
                    ) : null}
                    <p className={`text-xs font-bold uppercase text-[var(--muted)] ${mobileDecision ? "hidden md:block" : ""}`}>{commerceIsAlternative ? "Different product · separate buying option" : "Current buying option"}</p>
                    <p className={`mt-2 font-bold ${mobileDecision ? "hidden md:block" : ""}`}>{commerceProduct.amazonTitle ?? commerceProduct.name}</p>
                    {commerceIsAlternative ? <p className="mt-1 text-sm leading-5 text-[var(--muted)]">The exact reviewed listing is paused; this button is for the named alternative above.</p> : null}
                    {commerceProduct.purchaseCheck ? <p className={`mt-2 text-sm leading-6 text-[var(--muted)] ${mobileDecision ? "hidden md:block" : ""}`} data-review-purchase-check="true">{commerceProduct.purchaseCheck}</p> : null}
                    <div className="mt-3">
                      <AffiliateButton site={site.key} product={commerceProduct} offer={commerceOffer} position={commerceIsAlternative ? "review-first-viewport-verified-alternative" : "review-first-viewport"} firstViewport />
                    </div>
                  </div>
                ) : (
                  <div
                    className="mt-4 rounded-md border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950"
                    aria-label="First-screen retailer status"
                    data-commerce-paused={referenceOnly ? undefined : "true"}
                    data-commerce-reference={referenceOnly ? "true" : undefined}
                    data-first-viewport-commerce="true"
                  >
                    <p className="text-xs font-bold uppercase">{referenceOnly ? "Documentation reference" : "Exact retailer link paused"}</p>
                    <p className="mt-2 font-semibold">{referenceOnly ? "No verified US purchase link is provided. Compare the documented loading, hose and filter requirements below." : "The exact product listing is being rechecked. No unrelated product is substituted."}</p>
                  </div>
                )}
                <p className={`mt-5 text-lg leading-8 text-[var(--muted)] ${mobileDecision ? "hidden md:block" : ""}`}>{buyerFacingSummary(product.summary)}</p>
                {effectiveUpdatedAt ? (
                  <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-[var(--muted)]">
                    <Link className="underline underline-offset-4" href="/about">Prepared by the {site.name} editorial desk</Link>
                    <span>Updated {effectiveUpdatedAt}</span>
                  </div>
                ) : null}
                <div className={`mt-6 flex-wrap items-center gap-3 ${mobileDecision ? "hidden md:flex" : "flex"}`}>
                  <span className="rounded-md bg-[var(--brand-soft)] px-3 py-2 font-semibold text-[var(--brand-strong)]">{product.bestFor}</span>
                  <span className="rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm font-semibold text-[var(--muted)]">Price band: {product.priceBand}</span>
                </div>
                {asin ? <AmazonListingFreshness site={site.key} productSlug={product.slug} /> : null}
                {offerBlock ? (
                  <div
                    className="mt-5 rounded-md border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950"
                    data-commerce-paused={!commerceOffer ? "true" : undefined}
                  >
                    <p className="font-bold">Amazon purchase link paused</p>
                    <p className="mt-1" data-review-purchase-check={product.purchaseCheck ? "true" : undefined}>
                      {product.purchaseCheck ?? offerBlock.reason}
                    </p>
                    <p className="mt-2 text-xs">
                      Reviewed {offerBlock.checkedAt}.
                      {!product.purchaseCheck ? ` Recorded reference: ${offerBlock.observedListing}.` : null}
                    </p>
                  </div>
                ) : !referenceOnly && !commerceOffer && product.offers.length === 0 && product.purchaseCheck ? (
                  <div
                    className="mt-5 rounded-md border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950"
                    data-commerce-paused="true"
                  >
                    <p className="font-bold">Purchase link paused</p>
                    <p className="mt-1" data-review-purchase-check="true">{product.purchaseCheck}</p>
                  </div>
                ) : null}
                {commerceOffer && !mobileDecision ? (
                  <section
                    aria-label="Mobile purchase decision checks"
                    className="mt-5 rounded-md border border-[var(--border)] bg-white p-4 md:hidden"
                  >
                    <p className="text-xs font-bold uppercase text-[var(--muted)]">Decide before the product image</p>
                    <dl className="mt-2 divide-y divide-[var(--border)] text-sm leading-6">
                      <div className="grid gap-1 py-2">
                        <dt className="font-bold text-[var(--text)]">Best for</dt>
                        <dd className="text-[var(--muted)]">{product.bestFor}</dd>
                      </div>
                      <div className="grid gap-1 py-2">
                        <dt className="font-bold text-[var(--text)]">Skip when this matters</dt>
                        <dd className="text-[var(--muted)]">{product.cons[0]}</dd>
                      </div>
                      {conciseOfferNote(commerceOffer.priceNote) ? <div className="grid gap-1 py-2">
                        <dt className="font-bold text-[var(--text)]">Model check</dt>
                        <dd className="text-[var(--muted)]">{conciseOfferNote(commerceOffer.priceNote)}</dd>
                      </div> : null}
                    </dl>
                  </section>
                ) : null}
              </div>
              <div>
                {contextArtwork ? (
                  <section className="min-w-0 rounded-md border border-[var(--border)] bg-white p-5" aria-label="Model identity and key specifications" data-product-identity-panel="true">
                    <ModelScene product={product}/>
                    <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">{product.brand}</p>
                    <h2 className="mt-2 break-words text-xl font-bold leading-7">{displayName}</h2>
                    <dl className="mt-4 divide-y divide-[var(--border)] text-sm leading-6">
                      {identitySpecRows.map(([label, value]) => <div className="py-3" key={label}><dt className="font-semibold text-[var(--muted)]">{label}</dt><dd className="mt-1 break-words font-semibold">{value}</dd></div>)}
                    </dl>
                  </section>
                ) : <>
                  <div className={`relative w-full overflow-hidden rounded-md bg-[var(--surface-muted)] ${editorialDiagram ? "aspect-[18/11]" : "aspect-[4/3]"}`}>
                    <Image className={editorialDiagram ? "object-contain" : "object-cover"} src={displayImage} alt={displayImageAlt} fill priority sizes={editorialDiagram ? "(min-width: 1024px) 700px, 100vw" : "(min-width: 768px) 300px, 100vw"} />
                  </div>
                  {editorialDiagram ? (
                    <p className="mt-2 text-xs leading-5 text-[var(--muted)]">Editorial decision diagram; not a product photograph. <a className="font-semibold underline underline-offset-2" href={displayImage} target="_blank" rel="noopener noreferrer">Open full diagram</a></p>
                  ) : isEditorialCategoryImage(displayImage) ? (
                    <p className="mt-2 text-xs leading-5 text-[var(--muted)]">{editorialCategoryImageCaption}</p>
                  ) : product.imageAlt?.startsWith("Editorial ") ? (
                    <p className="mt-2 text-xs leading-5 text-[var(--muted)]">
                      Editorial image for visual context; the linked listing may have a different product appearance or configuration.
                    </p>
                  ) : null}
                </>}
              </div>
            </div>
            <DecisionReference site={site.key} slug={product.slug} />
            <div className="prose-lite mt-8">
              {searchOpportunity ? <SearchOpportunityBlock opportunity={searchOpportunity} /> : null}
              <SearchOpportunityBacklinks site={site.key} kind="product" slug={slug} />
              <BaseMarketEditionLinks site={site} basePath={`/reviews/${slug}`} />
              <div className={`not-prose mt-5 rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-5 ${mobileDecision ? "hidden md:block" : ""}`}>
                <h2 className="text-xl font-bold">Quick verdict</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <div>
                    <p className="text-xs font-bold uppercase text-[var(--muted)]">Best fit</p>
                    <p className="mt-1 font-semibold">{product.bestFor}</p>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase text-[var(--muted)]">Main upside</p>
                    <p className="mt-1 font-semibold">{product.pros[0]}</p>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase text-[var(--muted)]">Check first</p>
                    <p className="mt-1 font-semibold">{product.cons[0]}</p>
                  </div>
                </div>
              </div>
              <FitNotes slug={slug}/>
        <FieldNotes site={site.key} path={"/reviews/"+slug} />
              <PracticalCheck site={site.key} path={"/reviews/"+slug} />
        {!searchOpportunity || searchOpportunity.answer.trim() !== product.verdict?.trim() ? <>
              <h2>The decision</h2>
              <p>
                {product.verdict ??
                  `This pick works best when the product's strengths match your ${context}. The notes below separate the main upside from the trade-offs so it is easier to compare with nearby alternatives.`}
              </p>
              </> : null}
              {product.whyItMatters && product.whyItMatters.trim() !== product.verdict?.trim() ? (
                <>
                  <h2>Why it matters</h2>
                  <p>{product.whyItMatters}</p>
                </>
              ) : null}
              {site.key === "baby" && product.slug === "momcozy-deepclean-d8-bottle-washer" ? <BottleLoadWorksheet /> : null}
              {product.editorialSections?.map((section) => (
                <section key={section.heading}>
                  <h2>{buyerFacingHeading(section.heading)}</h2>
                  <p>{buyerFacingBody(section.body)}</p>
                </section>
              ))}
              {externalTests.length ? (
                <section className="not-prose mt-5 rounded-md border border-[var(--border)] bg-white p-5" aria-labelledby="independent-test-evidence">
                  <p className="text-xs font-bold uppercase text-[var(--muted)]">Performance patterns</p>
                  <h2 className="mt-2 text-xl font-bold" id="independent-test-evidence">Results that affect the buying decision</h2>
                  <p className="mt-2 text-sm leading-6 text-[var(--muted)]">These rows preserve each source&apos;s setup and limitations. Numbers from different environments are not combined into a synthetic benchmark.</p>
                  <div className="mt-4 divide-y divide-[var(--border)] md:hidden">
                    {externalTests.map((test) => (
                      <article className="py-5 first:pt-0 last:pb-0" key={test.url}>
                        <a className="font-bold text-[var(--brand-strong)] hover:underline" href={test.url} rel="noopener noreferrer" target="_blank">{test.source}</a>
                        {test.date ? <span className="mt-1 block text-xs font-semibold text-[var(--muted)]">{test.date}</span> : null}
                        <dl className="mt-4 space-y-4">
                          {[
                            ["Test conditions", test.testSetup],
                            ["Published result", test.result],
                            ["What it means", test.interpretation],
                            ["Limits", test.limitation],
                          ].map(([label, value]) => (
                            <div key={label}>
                              <dt className="text-xs font-bold uppercase text-[var(--muted)]">{label}</dt>
                              <dd className="mt-1 break-words text-sm font-semibold leading-6 text-[var(--text)]">{value}</dd>
                            </div>
                          ))}
                        </dl>
                      </article>
                    ))}
                  </div>
                  <div className="mt-4 hidden overflow-x-auto md:block" role="region" aria-label="Published test results" tabIndex={0}>
                    <table className="w-full min-w-[1050px] text-left text-sm">
                      <thead className="text-xs uppercase text-[var(--muted)]">
                        <tr>
                          <th className="border-b border-[var(--border)] px-3 py-3" scope="col">Source</th>
                          <th className="border-b border-[var(--border)] px-3 py-3" scope="col">Test conditions</th>
                          <th className="border-b border-[var(--border)] px-3 py-3" scope="col">Published result</th>
                          <th className="border-b border-[var(--border)] px-3 py-3" scope="col">What it means</th>
                          <th className="border-b border-[var(--border)] px-3 py-3" scope="col">Limits</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)] align-top">
                        {externalTests.map((test) => (
                          <tr key={test.url}>
                            <th className="px-3 py-4 font-bold" scope="row">
                              <a className="text-[var(--brand-strong)] hover:underline" href={test.url} rel="noopener noreferrer" target="_blank">{test.source}</a>
                              {test.date ? <span className="mt-1 block text-xs font-semibold text-[var(--muted)]">{test.date}</span> : null}
                            </th>
                            <td className="px-3 py-4 leading-6 text-[var(--muted)]">{test.testSetup}</td>
                            <td className="px-3 py-4 font-semibold leading-6 text-[var(--text)]">{test.result}</td>
                            <td className="px-3 py-4 leading-6 text-[var(--muted)]">{test.interpretation}</td>
                            <td className="px-3 py-4 leading-6 text-[var(--muted)]">{test.limitation}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              ) : null}
              <div className="not-prose mt-5 grid gap-5 lg:grid-cols-2">
                <section className="rounded-md border border-[var(--border)] bg-white p-5">
                  <h2 className="text-xl font-bold">Compatibility checks</h2>
                  <ul className="mt-4 space-y-3 text-sm leading-6 text-[var(--muted)]">
                    {compatibilityChecks.map((item) => (
                      <li className="flex gap-2" key={item}>
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand)]" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
              <div className="not-prose mt-5 grid min-w-0 gap-5 lg:grid-cols-2">
                <section className="min-w-0 rounded-md border border-[var(--border)] bg-white p-5">
                  <h2 className="text-xl font-bold">Key specifications</h2>
                  <div className="mt-4 overflow-x-auto" role="region" aria-label="Key specifications" tabIndex={0}>
                    <table className="w-full text-left text-sm">
                      <thead className="text-xs uppercase text-[var(--muted)]">
                        <tr>
                          <th className="border-b border-[var(--border)] pb-2 pr-4" scope="col">Spec</th>
                          <th className="border-b border-[var(--border)] pb-2" scope="col">Value to verify</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)]">
                        {officialSpecRows.map(([key, value]) => (
                          <tr key={key}>
                            <th className="py-3 pr-4 font-semibold text-[var(--muted)]" scope="row">{key}</th>
                            <td className="break-words py-3 font-bold text-[var(--text)]">{value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
              <h2>Where it wins</h2>
              <ul>
                {(product.amazonFeatures?.length ? product.amazonFeatures.slice(0, 3) : product.pros).map((pro) => (
                  <li key={pro}>{pro}</li>
                ))}
              </ul>
              <h2>Trade-offs</h2>
              <ul>
                {product.cons.map((con) => (
                  <li key={con}>{con}</li>
                ))}
              </ul>
              {product.alternatives?.length ? (
                <>
                  <h2>Also compare</h2>
                  <ul>
                    {product.alternatives.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </>
              ) : null}
              {comparisonProducts.length ? (
                <>
                  <h2>Compare nearby options</h2>
                  <div className="not-prose overflow-x-auto rounded-md border border-[var(--border)] bg-white" role="region" aria-label="Compare nearby options" tabIndex={0}>
                    <table className="w-full min-w-[760px] text-left text-sm">
                      <thead className="bg-[var(--surface-muted)] text-xs uppercase text-[var(--muted)]">
                        <tr>
                          <th className="px-4 py-3" scope="col">Product</th>
                          <th className="px-4 py-3" scope="col">Best for</th>
                          <th className="px-4 py-3" scope="col">Check first</th>
                          <th className="px-4 py-3" scope="col">Price band</th>
                          <th className="px-4 py-3" scope="col">Listing / reference</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)]">
                        {comparisonRows.map((item) => (
                          <tr key={item.slug}>
                            <th className="px-4 py-4 font-bold" scope="row">
                              <Link className="hover:text-[var(--brand-strong)] hover:underline" href={`/reviews/${item.slug}`}>
                                {item.amazonTitle ?? item.name}
                              </Link>
                            </th>
                            <td className="px-4 py-4 text-[var(--muted)]">{item.bestFor}</td>
                            <td className="px-4 py-4 text-[var(--muted)]">{item.cons[0]}</td>
                            <td className="px-4 py-4 font-bold">{item.priceBand}</td>
                            <td className="px-4 py-4 text-[var(--muted)]">
                              {safeProductListingReference(item)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="not-prose mt-4 grid gap-4 sm:grid-cols-2">
                    {comparisonProducts.map((comparison) =>
                      comparison ? (
                        <Link className="rounded-md border border-[var(--border)] bg-white p-5" href={`/reviews/${comparison.slug}`} key={comparison.slug}>
                          <p className="text-xs font-bold uppercase text-[var(--muted)]">{comparison.brand}</p>
                          <h3 className="mt-2 font-bold">{comparison.name}</h3>
                          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{comparison.bestFor}</p>
                        </Link>
                      ) : null,
                    )}
                  </div>
                </>
              ) : null}
              {relatedGuides.length ? (
                <>
                  <h2>Related setup guides</h2>
                  <div className="not-prose grid gap-4 sm:grid-cols-2">
                    {relatedGuides.map((guide) => (
                      <Link className="rounded-md border border-[var(--border)] bg-white p-5" href={`/guides/${guide.slug}`} key={guide.slug}>
                        <p className="text-xs font-bold uppercase text-[var(--muted)]">{guide.category}</p>
                        <h3 className="mt-2 font-bold">{guide.title}</h3>
                        <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{buyerFacingSummary(guide.dek)}</p>
                      </Link>
                    ))}
                  </div>
                </>
              ) : null}
              {relatedRoundups.length ? (
                <>
                  <h2>Comparisons featuring this product</h2>
                  <div className="not-prose grid gap-4 sm:grid-cols-2">
                    {relatedRoundups.map((roundup) => (
                      <Link className="rounded-md border border-[var(--border)] bg-white p-5" href={`/best/${roundup.slug}`} key={roundup.slug}>
                        <p className="text-xs font-bold uppercase text-[var(--muted)]">Comparison</p>
                        <h3 className="mt-2 font-bold">{roundup.title}</h3>
                        <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{buyerFacingSummary(roundup.dek)}</p>
                      </Link>
                    ))}
                  </div>
                </>
              ) : null}
              <details className="not-prose my-6 rounded-md border border-[var(--border)] bg-white p-5">
                <summary className="cursor-pointer font-bold">Exact listing and buying checks</summary>
                <p className="mt-3 text-sm leading-6">{displayName} · {safeProductListingReference(product)}</p>
                {conciseOfferNote(primaryOffers[0]?.priceNote) ? <p className="mt-2 text-sm leading-6">{conciseOfferNote(primaryOffers[0]?.priceNote)}</p> : null}
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6">
                  {purchaseChecks.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </details>
              <h2>Sources and methodology</h2>
              {evidencePresentation.note ? <p>{evidencePresentation.note}</p> : null}
              {product.sources?.length ? (
                <>
                  <h3>References checked</h3>
                  <ul>
                    {product.sources.map((source) => (
                      <li key={source.url}>
                        <ResearchLink href={source.url} rel="noopener noreferrer" target="_blank">{source.name}</ResearchLink>
                        {source.note ? ` — ${source.note}` : ""}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
          </article>
          <ProductSidebar>
            <div className="panel p-5" id="buying-options" data-sticky-commerce-suppress={product.offers.length > 0 || commerceOffer ? "" : undefined}>
              <h2 className="text-xl font-bold">{referenceOnly ? "Buying status" : "Buying options"}</h2>
              <div className="mt-4 space-y-3">
                {product.offers.length === 0 && !commerceOffer ? (
                  <p className="text-sm leading-6 text-[var(--muted)]">
                    {referenceOnly ? "This model has no verified US purchase link here. See the separately identified alternatives and manufacturer sources in this guide." : product.purchaseCheck ?? (offerBlock
                      ? "No purchase button is shown while the exact Amazon product identity or availability is unresolved."
                      : "Buying links are being updated.")}
                  </p>
                ) : null}
                {product.offers.map((offer) => (
                  <div className="rounded-md border border-[var(--border)] p-3" key={offer.merchant}>
                    <p className="font-bold">{offer.merchant}</p>
                    {conciseOfferNote(offer.priceNote) ? <p className="mt-1 text-sm text-[var(--muted)]">{conciseOfferNote(offer.priceNote)}</p> : null}
                    {product.purchaseCheck ? <p className="mt-2 text-sm leading-6 text-[var(--muted)]" data-review-purchase-check="true">{product.purchaseCheck}</p> : null}
                    <div className="mt-3">
                      <AffiliateButton site={site.key} product={product} offer={offer} position="review-sidebar" />
                    </div>
                  </div>
                ))}
                {product.offers.length === 0 && commerceProduct && commerceOffer ? (
                  <div className="rounded-md border border-[var(--border)] p-3">
                    <p className="text-xs font-bold uppercase text-[var(--muted)]">Different product · separate buying option</p>
                    <p className="mt-1 font-bold">{commerceProduct.amazonTitle ?? commerceProduct.name}</p>
                    {conciseOfferNote(commerceOffer.priceNote) ? <p className="mt-1 text-sm text-[var(--muted)]">{conciseOfferNote(commerceOffer.priceNote)}</p> : null}
                    {commerceProduct.purchaseCheck ? <p className="mt-2 text-sm leading-6 text-[var(--muted)]" data-review-purchase-check="true">{commerceProduct.purchaseCheck}</p> : null}
                    <div className="mt-3">
                      <AffiliateButton site={site.key} product={commerceProduct} offer={commerceOffer} position="review-sidebar-verified-alternative" />
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
            {product.scores.length ? <div className="panel p-5">
              <h2 className="text-xl font-bold">Decision factors</h2>
              <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Use these factors to compare the product with nearby alternatives.</p>
              <ul className="mt-4 space-y-3 text-sm font-semibold">
                {product.scores.map((score) => (
                  <li className="rounded-md bg-[var(--surface-muted)] px-3 py-2" key={score.label}>{score.label}</li>
                ))}
              </ul>
            </div> : null}
            {!referenceOnly ? <div className="panel p-5">
              <h2 className="text-xl font-bold">Specs</h2>
              <dl className="mt-4 divide-y divide-[var(--border)]">
                {productSpecificationEntriesForDisplay(product)
                  .filter(([key]) => key !== "Link status")
                  .map(([key, value]) => (
                  <div className="grid min-w-0 gap-2 py-3 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] sm:gap-4" key={key}>
                    <dt className="font-semibold text-[var(--muted)]">{key}</dt>
                    <dd className="min-w-0 break-words font-bold sm:text-right">{value}</dd>
                  </div>
                  ))}
              </dl>
            </div> : null}
          </ProductSidebar>
        </div>
      </div>
    </main>
  );
}
import { DecisionReference } from "@/components/DecisionReference";
