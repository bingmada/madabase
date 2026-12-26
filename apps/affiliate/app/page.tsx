import { SetupEntry } from "../../shared/setups/Entry";
import { FieldLab } from "../../shared/FieldLab";
import { RoomJournal } from "@/components/RoomCover";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { DecisionModules, Hero, RoundupCard, TrustBar } from "@/components/LayoutParts";
import { CategoryBrowser } from "@/components/CategoryBrowser";
import { DiscoveryHome } from "@/components/DiscoveryHome";
import { NetworkHome } from "@/components/NetworkHome";
import { siteGuides, siteRoundups, siteTools } from "@/lib/content";
import { itemListSchema, organizationSchema, pageMetadata, websiteSchema } from "@/lib/seo";
import { shoppingChoicesForSite } from "@/lib/shopping-catalog";
import { siteDecisionModules } from "@/lib/site-decision-modules";
import { siteSearchDemandHomepagePriorities } from "@/lib/search-demand-priorities";
import { librarySearch } from "@/lib/library-search";
import { getCurrentSite } from "@/lib/sites";
import { SiteShoppingBrowser as ShoppingBrowser } from "@/components/SiteShoppingBrowser";

function newestAndFoundational<T extends { slug: string }>(items: T[], newestCount: number, foundationalCount: number) {
  const candidates = [...items.slice(-newestCount).reverse(), ...items.slice(0, foundationalCount)];
  return candidates.filter((item, index) => candidates.findIndex(candidate => candidate.slug === item.slug) === index);
}

function demandLedSelection<T>(items: T[], priorityPaths: string[], pathFor: (item: T) => string, fallback: T[], limit: number) {
  const byPath = new Map(items.map(item => [pathFor(item), item]));
  const candidates = [...priorityPaths.map(path => byPath.get(path)), ...fallback].filter((item): item is T => Boolean(item));
  return candidates.filter((item, index) => candidates.findIndex(candidate => pathFor(candidate) === pathFor(item)) === index).slice(0, limit);
}

export async function generateMetadata() {
  const site = await getCurrentSite();
  return pageMetadata(site, "/", site.name, site.description);
}

export default async function HomePage() {
  const site = await getCurrentSite();
  if (site.key === "network") return <NetworkHome site={site} />;
  const choices = shoppingChoicesForSite(site.key);
  const roundups = siteRoundups(site.key).filter(item => !item.discoveryExcluded);
  const guides = siteGuides(site.key).filter(item => !item.discoveryExcluded);
  const tools = siteTools(site.key).filter(item => !item.discoveryExcluded);
  const demandPriorities = siteSearchDemandHomepagePriorities(site.key);
  const decisionModules = siteDecisionModules(site.key);
  const priorityPaths = demandPriorities.map(item => item.path);
  const featuredRoundups = demandLedSelection(roundups, priorityPaths, roundup => `/best/${roundup.slug}`, newestAndFoundational(roundups, 3, 3), 6);
  const featuredGuides = demandLedSelection(guides, priorityPaths, guide => `/guides/${guide.slug}`, newestAndFoundational(guides, 3, 3), 6);
  const discoveryItems = [
    ...choices.map(choice => ({ name: choice.name, path: choice.href })),
    ...featuredRoundups.map(roundup => ({ name: roundup.title, path: `/best/${roundup.slug}` })),
    ...featuredGuides.map(guide => ({ name: guide.title, path: `/guides/${guide.slug}` })),
    ...tools.map(tool => ({ name: tool.title, path: `/tools/${tool.slug}` })),
  ];

  return (
    <main>
      <JsonLd data={organizationSchema(site)} />
      <JsonLd data={websiteSchema(site)} />
      <JsonLd data={itemListSchema(site, `${site.name} models, buying guides and tools`, discoveryItems)} />
      <Hero site={site} />
      <div className="shell"><SetupEntry site={site.key} /></div>
      <section className="shell py-8 sm:py-10" id="reviews" aria-label="Find and compare products">
        <ShoppingBrowser choices={choices} initialSite={site.key} />
      </section>
      <div className="shell"><FieldLab site={site.key} /></div>
      <TrustBar />
      <section className="section bg-white" id="guides">
        <div className="shell">
          <div className="max-w-2xl">
            <p className="eyebrow">Buying guides &amp; setup help</p>
            <h2 className="mt-3 text-3xl font-black">Have a question before you choose?</h2>
            <p className="mt-3 leading-7 text-[var(--muted)]">Find the model’s fit limits, care instructions, compatibility checks or a comparison of the options.</p>
          </div>
          <div className="mt-6" id="reference-library"><CategoryBrowser key={site.key} site={site.key} initial={librarySearch(site.key)} /></div>
          {featuredRoundups.length ? <div className="mt-10">
            <h3 className="text-xl font-bold">Buying comparisons</h3>
            <div className="mt-5 grid gap-4 md:grid-cols-2">{featuredRoundups.map(roundup => <RoundupCard key={roundup.slug} roundup={roundup} />)}</div>
          </div> : null}
          {featuredGuides.length ? <div className="mt-10">
            <h3 className="text-xl font-bold">Fit, setup &amp; ownership guides</h3>
            <ul className="mt-5 grid gap-x-8 gap-y-5 md:grid-cols-2">{featuredGuides.map(guide => <li key={guide.slug} className="border-t border-[var(--border)] pt-4">
              <Link className="font-bold text-[var(--brand-strong)] underline-offset-4 hover:underline" href={`/guides/${guide.slug}`}>{guide.title} →</Link>
              <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{guide.dek}</p>
            </li>)}</ul>
          </div> : null}
          {tools.length ? <section className="mt-10 border-t border-[var(--border)] pt-8" id="tools" aria-labelledby="planning-tools-heading">
            <h3 className="text-xl font-bold" id="planning-tools-heading">Planning tools &amp; calculators</h3>
            <div className="mt-5 grid gap-4 md:grid-cols-3">{tools.map(tool => <Link className="panel p-5" href={`/tools/${tool.slug}`} key={tool.slug}>
              <h4 className="text-lg font-bold">{tool.title}</h4>
              <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{tool.dek}</p>
            </Link>)}</div>
          </section> : null}
        </div>
      </section>
      <DiscoveryHome site={site.key} />
      {demandPriorities.length ? <section className="section bg-[var(--surface-muted)]" aria-labelledby="buyer-questions-heading">
        <div className="shell">
          <p className="eyebrow">Specific buying questions</p>
          <h2 className="mt-3 text-3xl font-black" id="buyer-questions-heading">Check the detail that could change your choice</h2>
          <ul className="mt-6 grid gap-x-8 gap-y-5 md:grid-cols-2">{demandPriorities.map(priority => <li key={priority.path} className="border-t border-[var(--border)] pt-4">
            <Link className="font-bold text-[var(--brand-strong)] underline-offset-4 hover:underline" href={priority.path}>{priority.queryFamily} →</Link>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{priority.decision}</p>
          </li>)}</ul>
        </div>
      </section> : null}
      <DecisionModules modules={decisionModules} />
      <RoomJournal site={site} />
    </main>
  );
}
