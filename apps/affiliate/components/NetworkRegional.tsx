import Link from "next/link";
import type { SiteConfig } from "@/lib/sites";
import type { MarketProfile } from "@/lib/markets";
import type { LocalizedMarketPage,LocalizedMarketVariant } from "@/lib/market-content";
import { findGuide,findProduct,findRoundup,findTool } from "@/lib/content";
import { guideDecisionPurchaseOption } from "@/lib/guide-decision-purchase";
import { amazonFamilyProductIdentity,findAmazonFamilyProduct } from "@/lib/amazon-family-products";
import { amazonAsinAffiliateUrl } from "@/lib/affiliate-tracking";
import { compatibilityTopicForGuide } from "@/lib/compatibility-topics";
import { compatibilityPurchaseOptions } from "@/lib/compatibility-purchase-options";
import { absoluteUrl } from "@/lib/seo";
import { isBlockedAmazonSource } from "@/lib/amazon-offer-blocks";
import { buyerFacingBody,buyerFacingHeading } from "@/lib/conversion-copy";
import { NetworkComparison,NetworkDecisionTable,NetworkReview,NetworkSources } from "./NetworkContent";
import { NetworkCategory } from "./NetworkHome";
import { NetworkContinuation,NetworkPageLead,NetworkRegionalScope } from "./NetworkJourney";
import { CalculatorTool } from "./Calculator";
import { CompatibilityPlanner } from "./CompatibilityPlanner";
import { DecisionReference } from "./DecisionReference";
import { DecisionWorkedExamples } from "./DecisionWorkedExamples";
import { GuideTaskAlternative } from "./GuideTaskAlternative";
import { AffiliateButton } from "./AffiliateButton";
import { JsonLd } from "./JsonLd";

function regionalProductReferenceCopy(market: MarketProfile) {
  if (market.key === "de") return {
    title: "US-Modellreferenz · lokales Angebot nicht verifiziert",
    identity: "Referenz aus der US-Recherche",
    body: "Die Recherche und die gegebenenfalls verlinkte Kaufoption beziehen sich auf das benannte US-Modell. Ein passendes deutsches Modell, der genaue lokale Lieferumfang, gegebenenfalls erforderliche Netzteile und regionale Unterstützung sind nicht unabhängig bestätigt.",
    routing: "Eine OneLink-Weiterleitung bestätigt weder dasselbe Modell noch ein passendes lokales Verkaufspaket oder dessen Stromversorgung.",
    original: "US-Originalrecherche mit Modell- und Quellenangaben öffnen (Englisch)",
    urevo: "Die US-Unterlagen für E1L/URTM041 nennen 110–120 V. Sie bestätigen keine deutsche 230-V-Ausführung; E1L Pro ist ein anderes Modell.",
    be67: "Die Recherche beschreibt das US-BE67-Zweierpaket. Deutsches beziehungsweise EU-Modell, Funkfreigabe, tatsächliche Knotenzahl und jedes mitgelieferte Netzteil müssen separat bestätigt werden.",
  };
  if (market.key === "nl") return {
    title: "Amerikaanse modelreferentie · lokaal aanbod niet geverifieerd",
    identity: "Referentie uit het Amerikaanse onderzoek",
    body: "Het onderzoek en een eventueel gekoppelde koopoptie gaan over het genoemde Amerikaanse model. Een passend Nederlands model, de exacte lokale pakketinhoud, eventuele voedingen en regionale ondersteuning zijn niet onafhankelijk bevestigd.",
    routing: "Een OneLink-doorverwijzing bevestigt niet hetzelfde model, een passend lokaal verkooppakket of de voeding daarvan.",
    original: "Open het Amerikaanse onderzoek met modelgegevens en bronnen (Engels)",
    urevo: "De Amerikaanse documentatie voor E1L/URTM041 vermeldt 110–120 V. Dit bevestigt geen Nederlandse 230V-uitvoering; E1L Pro is een ander model.",
    be67: "Het onderzoek beschrijft het Amerikaanse BE67-pakket met twee nodes. Het Nederlandse of EU-model, toegestane radiofuncties, werkelijke nodeaantal en elke meegeleverde voeding moeten afzonderlijk worden bevestigd.",
  };
  const country = market.key === "gb" ? "UK" : "Canadian";
  return {
    title: "US model reference · local offer not verified",
    identity: "US research reference",
    body: `The research and any linked purchase option describe the named US model. A matching ${country} model, complete local sale package, any required power supplies and regional support have not been independently verified.`,
    routing: "A OneLink redirect does not establish a model match, equivalent local sale package or suitable power supply.",
    original: "Read the original US research, exact model and sources",
    urevo: market.key === "gb"
      ? "The US E1L/URTM041 documentation specifies 110–120 V. It does not qualify a UK 230 V unit; E1L Pro is a different model."
      : "The US E1L/URTM041 documentation specifies 110–120 V. The exact Canadian model, supplied instructions, power and warranty still need separate confirmation; E1L Pro is a different model.",
    be67: `The research describes the US BE67 two-pack. Establish the actual ${country} model, supported radios, node count and each supplied power adapter separately.`,
  };
}

/** Shared by both regional templates so their product CTA boundary stays visible. */
export function RegionalProductReferencePanel({market,basePath,referenceName,slug,paused=false,framed=true}:{
  market:MarketProfile; basePath:string; referenceName:string; slug:string; paused?:boolean; framed?:boolean;
}) {
  const copy=regionalProductReferenceCopy(market);
  const modelNote=slug==="urevo-smart-walking-pad"?copy.urevo:slug==="tp-link-deco-be67-wifi-7-mesh"?copy.be67:undefined;
  return <div className={framed?"mt-4 rounded-md border border-[var(--border)] bg-white p-4":"mb-4 border-b border-[var(--border)] pb-4"} lang={market.languageTag} data-regional-product-reference="true" data-regional-model-scope="true" data-first-viewport-commerce={paused?"true":undefined} data-commerce-paused={paused?"true":undefined}>
    <p className="eyebrow">{copy.title}</p>
    <p className="mt-2 text-sm font-semibold leading-6">{copy.identity}: {referenceName}</p>
    <p className="mt-2 text-sm leading-6">{copy.body}</p>
    {modelNote?<p className="mt-2 text-sm leading-6">{modelNote}</p>:null}
    <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{copy.routing}</p>
    <Link className="mt-3 inline-block text-sm font-bold underline underline-offset-4" href={basePath} hrefLang="en-US">{copy.original}</Link>
  </div>;
}

export function NetworkRegionalContent({site,market,page,variant}:{site:SiteConfig;market:MarketProfile;page:LocalizedMarketPage;variant:LocalizedMarketVariant}) {
  const path=`/${page.route}/${page.slug}`;
  const comparison=page.route==="best"?findRoundup("network",page.slug):undefined;
  const product=page.route==="reviews"?findProduct("network",page.slug):undefined;
  const guide=page.route==="guides"?findGuide("network",page.slug):undefined;
  const tool=page.route==="tools"?findTool("network",page.slug):undefined;
  const schema={"@context":"https://schema.org","@type":"Article",headline:variant.title,description:variant.dek,url:absoluteUrl(site,`/${market.routeSlug}${path}`),inLanguage:market.languageTag,author:{"@type":"Organization",name:`${site.name} editorial desk`},citation:(page.sourceLinks??[]).filter(source=>!isBlockedAmazonSource("network",source.url)).map(source=>source.url)};
  if(comparison)return <><JsonLd data={schema}/><NetworkComparison site={site} roundup={comparison} market={market}/></>;
  if(product&&page.commercePausedReason)return <main className="shell network-article" lang={market.languageTag} data-network-regional-content="reviews" data-network-regional-reference-only="true">
    <JsonLd data={schema}/><NetworkPageLead path={path} market={market}/>
    <header><p className="eyebrow">{market.labels.edition}</p><h1>{variant.title}</h1><p className="network-dek">{variant.dek}</p></header>
    <RegionalProductReferencePanel market={market} basePath={path} referenceName={product.amazonTitle??product.name} slug={page.slug} paused/>
    <section className="network-decision"><h2>{market.labels.quickAnswer}</h2><p>{variant.quickAnswer}</p></section>
    <article className="network-article-section prose-lite">{variant.sections.map(section=><section key={section.heading}><h2>{buyerFacingHeading(section.heading)}</h2><p>{buyerFacingBody(section.body)}</p></section>)}</article>
    <section className="network-article-section"><h2>{market.labels.buyerChecks}</h2><ul className="list-disc space-y-3 pl-5 text-sm leading-7">{variant.checkoutChecks.map(check=><li key={check}>{check}</li>)}</ul></section>
    <section className="network-article-section" id="network-regional-sources"><h2>{market.labels.evidence}</h2><NetworkSources sources={(page.sourceLinks??product.sources??[]).filter(source=>!/^https:\/\/(?:[a-z0-9-]+\.)?amazon\.[a-z.]+\//i.test(source.url))}/><Link className="network-text-link" href={path} hrefLang="en-US">{market.labels.originalEdition} →</Link></section>
    <NetworkContinuation path={path} market={market}/>
  </main>;
  if(product)return <><JsonLd data={schema}/><NetworkReview site={site} product={product} market={market} variant={variant}/></>;
  if(page.route==="categories")return <NetworkCategory site={site} slug={page.slug} market={market}/>;
  const primary=guide??tool;
  if(!primary)return null;
  const family=guide?.familySlug?findAmazonFamilyProduct("network",guide.familySlug):undefined;
  const familyDecision=guide?.decisionPurchase&&family&&!family.offerBlock&&guide.decisionPurchase.asin===family.asin?guide.decisionPurchase:undefined;
  const direct=guide?guideDecisionPurchaseOption(guide,(guide.relatedProducts??[]).flatMap(slug=>{const item=findProduct("network",slug);return item?[item]:[];})):undefined;
  const identity=familyDecision&&family?amazonFamilyProductIdentity(family):direct?.product;
  const offer=familyDecision&&family?{merchant:"Amazon US",url:amazonAsinAffiliateUrl("network",family.asin),label:"Check this exact ASIN on Amazon US",priceNote:"Confirm the actual regional model and complete selected offer."}:direct?.offer;
  const decision=familyDecision??(direct?guide?.decisionPurchase:undefined);
  const checker=guide?compatibilityTopicForGuide("network",guide.slug):undefined;
  return <main className="shell network-article" lang="en" data-network-regional-content={page.route}><JsonLd data={schema}/><NetworkPageLead path={path} market={market}/><header lang={market.languageTag}><p className="eyebrow">{market.labels.edition}</p><h1>{variant.title}</h1><p className="network-dek">{variant.dek}</p></header><NetworkRegionalScope market={market}/>
    {guide?<section className="network-decision"><h2>Decision from the shared English research</h2><p>{guide.quickAnswer??guide.sections[0]?.body}</p></section>:null}
    <nav className="network-article-toc" aria-label="On this page"><a href="#network-regional-reference">Technical reference</a><a href="#network-next-step">Next step</a><a href="#network-regional-sources">Sources</a></nav>
    {tool?<><CalculatorTool tool={tool}/><section className="prose-lite mt-8">{tool.sections?.map(section=><section key={section.heading}><h2>{section.heading}</h2><p>{section.body}</p></section>)}</section></>:null}
    {checker==="ethernet"?<CompatibilityPlanner topic="ethernet" purchaseOptions={compatibilityPurchaseOptions("network","ethernet")}/>:null}
    {guide?<><NetworkDecisionTable table={guide.comparisonTable}/><DecisionWorkedExamples site="network" slug={guide.slug}/><DecisionReference site="network" slug={guide.slug}/><article className="prose-lite mt-10" id="network-regional-reference">{guide.sections.map(section=><section key={section.heading}><h2>{section.heading}</h2><p>{section.body}</p></section>)}</article><GuideTaskAlternative site="network" slug={guide.slug} market={market.key}/>{decision&&identity&&offer?<section className="network-article-section network-purchase" data-guide-decision-purchase="true"><h2>When {decision.model} fits</h2><p>{decision.qualifies}</p><p>{decision.stop}</p><AffiliateButton site="network" product={identity} offer={offer} market={market.key} position="network-regional-qualified-model" resolveCreatorsListing={false} modelLabel={decision.model} sticky={false}/><p>{decision.keep}</p></section>:null}</>:null}
    <NetworkContinuation path={path} market={market}/><section className="network-article-section" lang={market.languageTag}><h2>{market.labels.buyerChecks}</h2><ul className="list-disc space-y-3 pl-5 text-sm leading-7">{variant.checkoutChecks.map(check=><li key={check}>{check}</li>)}</ul></section><section className="network-article-section" id="network-regional-sources"><h2>Sources and full original reference</h2><NetworkSources sources={guide?.sources??page.sourceLinks??[]}/><Link className="network-text-link" href={path}>Read the original US research and all model-specific controls →</Link></section>
  </main>;
}
