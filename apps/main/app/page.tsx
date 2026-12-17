import Link from "next/link";
import { ArrowRight, Check, Compass, FileCheck2, RefreshCw } from "lucide-react";
import { JsonLd } from "@/components/JsonLd";
import { GuideCard } from "@/components/PageParts";
import { TrackedLink } from "@/components/TrackedLink";
import { guides, publications, researchItems } from "@/lib/content";
import { ShoppingBrowser } from "../../shared/ShoppingBrowser";
import type { ShoppingChoice } from "../../shared/shopping";
import shoppingCatalog from "@/lib/shopping-catalog.json";
import { pageMetadata, siteDescription, siteName, siteUrl } from "@/lib/seo";

export const metadata = pageMetadata(`${siteName} | Independent buying research`, siteDescription);

const shoppingCategories = [
  { number: "01", name: "Home office", description: "Desks, chairs, monitor arms, docks and video calls.", href: "https://homeoffice.madabase.com/", action: "Build your workspace" },
  { number: "02", name: "Home networking", description: "Wi-Fi coverage, mesh, modems, switches and backup power.", href: "https://network.madabase.com/", action: "Plan your network" },
  { number: "03", name: "Smart home", description: "Locks, doorbells, water alerts, sensors and heating controls.", href: "https://smarthome.madabase.com/", action: "Choose an upgrade" },
  { number: "04", name: "Baby gear", description: "Bottle care, carriers, travel strollers and monitors.", href: "https://baby.madabase.com/", action: "Find gear for your routine" },
  { number: "05", name: "Pet care", description: "Feeders, fountains, litter care, cameras and air purifiers.", href: "https://pets.madabase.com/", action: "Plan everyday pet care" },
];

const decisionPaths = [
  {
    label: "Connected home",
    title: "Build the network before the automations.",
    body: "Sequence coverage, wired backhaul, controllers, and devices so the final system remains understandable.",
    href: "/guides/connected-home-buying-order",
  },
  {
    label: "Work and focus",
    title: "Fix recurring friction in the right order.",
    body: "Start with connectivity and fit, then improve lighting, meetings, and the smaller accessories around them.",
    href: "/guides/home-office-network-and-ergonomics",
  },
  {
    label: "Recurring cost",
    title: "Price the service, not only the device.",
    body: "Separate included functions from paid alerts, recording, AI features, and extra-device fees.",
    href: "/guides/household-tech-subscription-checklist",
  },
];

export default function HomePage() {
  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteName,
    url: siteUrl,
    description: siteDescription,
    subOrganization: publications.map((publication) => ({ "@type": "Organization", name: publication.name, url: publication.domain })),
  };
  const website = { "@context": "https://schema.org", "@type": "WebSite", name: siteName, alternateName: "madabase.com", url: siteUrl };

  return (
    <main>
      <JsonLd data={organization} />
      <JsonLd data={website} />

      <section className="shop-hero">
        <div className="shell">
          <p className="shop-eyebrow">Madabase · independent buying research</p>
          <h1>Find gear that fits your home.</h1>
          <p>Choose a category, narrow the job, and compare specific models. See what fits, what needs checking, and when to keep what you already own.</p>
          <div className="shop-hero-actions"><a href="#choose-products">Find &amp; compare models ↓</a><Link href="/search">Search a model or question</Link></div>
          <div className="shop-category-grid" id="categories">{shoppingCategories.map(category => <article className="shop-category-card" key={category.name}>
            <p className="shop-eyebrow">{category.number}</p><h2>{category.name}</h2><p>{category.description}</p>
            <a href={category.href}>{category.action} →</a>
          </article>)}</div>
        </div>
      </section>
      <div className="shell"><ShoppingBrowser choices={shoppingCatalog as ShoppingChoice[]} title="Find a model for the job" /></div>

      <section className="signal-strip" aria-label="Editorial principles">
        <div className="shell signal-grid">
          <p><FileCheck2 size={18} aria-hidden="true" /><span><strong>Sources visible</strong> Official specifications and limitations stay attached to the decision.</span></p>
          <p><Compass size={18} aria-hidden="true" /><span><strong>Fit before hype</strong> The best option depends on the room, routine, person, and ecosystem.</span></p>
          <p><RefreshCw size={18} aria-hidden="true" /><span><strong>Updates recorded</strong> Model, price, subscription, and compatibility risks are revisited.</span></p>
        </div>
      </section>

      <section className="section"><div className="shell"><p className="eyebrow">Compatibility and upgrades</p><h2>Start with the equipment you already own.</h2><div className="discovery-grid">
        <article className="discovery-card"><h3><a href="https://network.madabase.com/guides/deco-be63-ethernet-backhaul-setup">Plan Deco Ethernet backhaul →</a></h3><p>Trace the router or access point path and save a port-by-port checklist.</p></article>
        <article className="discovery-card"><h3><a href="https://smarthome.madabase.com/guides/tapo-p125m-vs-p110m">Tapo P110M or P125M? →</a></h3><p>Compare two Matter plugs by energy readings, outlet space and pack size.</p></article>
        <article className="discovery-card"><h3><a href="https://homeoffice.madabase.com/compatibility">Displays, docks, monitor arms and Tiny PCs →</a></h3><p>Check the host, installation conditions and missing parts before choosing an upgrade.</p></article>
        <article className="discovery-card"><h3><a href="https://network.madabase.com/compatibility/ethernet">NAS and Ethernet bottlenecks →</a></h3><p>Map link-rate limits and the switch ports needed by the complete setup.</p></article>
      </div></div></section>
      <section className="section research-section">
        <div className="shell">
          <div className="section-heading split-heading">
            <div>
              <p className="eyebrow">Recently checked</p>
              <h2>What changed, and why it matters.</h2>
            </div>
            <Link className="text-link" href="/research">View all selected research <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <div className="research-list">
            {researchItems.slice(0, 6).map((item, index) => (
              <article className="research-row" key={item.href}>
                <span className="research-index">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <p className="eyebrow">{item.topic} · {item.publication}</p>
                  <h3>{item.title}</h3>
                  <p>{item.change}</p>
                </div>
                <div className="research-action">
                  <span>{item.updated}</span>
                  <TrackedLink aria-label={`Read ${item.title}`} href={item.href} position="home-research" publication={item.publication}>
                    <ArrowRight size={20} aria-hidden="true" />
                  </TrackedLink>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section path-section">
        <div className="shell">
          <div className="section-heading">
            <p className="eyebrow">Cross-category guides</p>
            <h2>Some purchases only make sense in sequence.</h2>
            <p>These original Madabase guides connect decisions that would otherwise be split between product categories.</p>
          </div>
          <div className="path-grid">
            {decisionPaths.map((path, index) => (
              <Link className="path-item" href={path.href} key={path.href}>
                <span className="path-number">0{index + 1}</span>
                <p className="eyebrow">{path.label}</p>
                <h3>{path.title}</h3>
                <p>{path.body}</p>
                <span className="text-link">Follow the decision path <ArrowRight size={16} aria-hidden="true" /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section guide-preview-section">
        <div className="shell">
          <div className="section-heading split-heading">
            <div>
              <p className="eyebrow">Decision library</p>
              <h2>Plan the setup before choosing the object.</h2>
            </div>
            <Link className="text-link" href="/guides">Browse all guides <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <div className="guide-grid">
            {guides.map((guide) => <GuideCard guide={guide} key={guide.slug} />)}
          </div>
        </div>
      </section>

      <section className="method-band">
        <div className="shell method-band-grid">
          <div>
            <p className="eyebrow on-dark">Our standard</p>
            <h2>Evidence should change the recommendation.</h2>
            <p>We separate verified specifications from independent research and hands-on experience. Version drift, subscriptions, compatibility, fit, and return risk stay visible because they can reverse an otherwise attractive choice.</p>
            <Link className="button button-light" href="/methodology">Read the methodology <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
          <ul className="method-checks">
            <li><Check size={18} aria-hidden="true" />Exact model and variant checks</li>
            <li><Check size={18} aria-hidden="true" />Official sources and dated updates</li>
            <li><Check size={18} aria-hidden="true" />Best-for and skip reasons</li>
            <li><Check size={18} aria-hidden="true" />Recurring cost and ecosystem risk</li>
            <li><Check size={18} aria-hidden="true" />Clear affiliate disclosure</li>
          </ul>
        </div>
      </section>
    </main>
  );
}
