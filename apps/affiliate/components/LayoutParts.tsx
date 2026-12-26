import { setupNav } from "../../shared/setups/catalog";
import { ArrowRight, CheckCircle2, Scale, Search, ShieldCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { buyerFacingSummary } from "@/lib/conversion-copy";
import { editorialImageAlt, isEditorialCategoryImage, editorialImageForDisplay } from "@/lib/editorial-image";
import { hasRejectedListingIdentity } from "@/lib/product-listing-display";
import type { SiteDecisionModule } from "@/lib/site-decision-modules";
import type { SiteConfig } from "@/lib/sites";
import type { Product, Roundup } from "@/lib/types";
import { TaskNavigation } from "./TaskNavigation";
import { PageCommissionDisclosure } from "./PageCommissionDisclosure";
import { NetworkChrome } from "./NetworkChrome";

import { StudioHeader } from "../../shared/StudioHeader";
import { AffiliateButton } from "./AffiliateButton";
import { catalogPurchases } from "@/lib/catalog-purchase";
import { shoppingChoicesForSite } from "@/lib/shopping-catalog";
import { RoomCover } from "./RoomCover";

export function SiteChrome({ site, children }: { site: SiteConfig; children: React.ReactNode }) {
  if (site.key === "network") return <NetworkChrome site={site}>{children}</NetworkChrome>;
  return (
    <body data-site={site.key}>
      <StudioHeader site={site.key} nav={[
        ["Guides","/#guides"],["Compare","/#choose-products"],["Tools","/#tools"],...setupNav,
        ...(site.key==="homeoffice"?[["Compatibility","/compatibility"]]:[]),
        ...site.categories.map(c=>[c.name,"/categories/"+c.slug]),["Methodology","/methodology"]
      ]}>
        <details><summary>Browse guide topics</summary><TaskNavigation site={site.key}/></details>
      </StudioHeader>
      {children}
      <footer className="border-t border-[var(--border)] bg-white">
        <div className="shell py-8 text-sm leading-6 text-[var(--muted)]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link className="font-semibold text-[var(--text)] hover:text-[var(--brand-strong)]" href="/">
              {site.name}
            </Link>
            <nav className="flex flex-wrap gap-x-4 gap-y-2 font-semibold" aria-label="Site information">
              <Link className="hover:text-[var(--brand-strong)]" href="/about">
                About
              </Link>
              <Link className="hover:text-[var(--brand-strong)]" href="/methodology">
                Methodology
              </Link>
              <Link className="hover:text-[var(--brand-strong)]" href="https://madabase.com/editorial-policy">
                Editorial policy
              </Link>
              <Link className="hover:text-[var(--brand-strong)]" href="/affiliate-disclosure">
                Affiliate disclosure
              </Link>
              <Link className="hover:text-[var(--brand-strong)]" href="/privacy">
                Privacy
              </Link>
              <Link className="hover:text-[var(--brand-strong)]" href="/contact">
                Contact
              </Link>
            </nav>
          </div>
          <PageCommissionDisclosure>{site.disclosure}</PageCommissionDisclosure>
          <nav className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold uppercase tracking-[0.12em]" aria-label="Madabase network">
            <a className="hover:text-[var(--brand-strong)]" href="https://madabase.com">Madabase research</a>
            <a className="hover:text-[var(--brand-strong)]" href="https://pets.madabase.com">Pet gear</a>
            <a className="hover:text-[var(--brand-strong)]" href="https://homeoffice.madabase.com">Home office</a>
            <a className="hover:text-[var(--brand-strong)]" href="https://baby.madabase.com">Baby gear</a>
            <a className="hover:text-[var(--brand-strong)]" href="https://network.madabase.com">Home network</a>
            <a className="hover:text-[var(--brand-strong)]" href="https://smarthome.madabase.com">Smart home</a>
          </nav>
        </div>
      </footer>
    </body>
  );
}

export function Hero({ site }: { site: SiteConfig }) {
  const copy = {
    pet: { title: "Find gear for your pet’s daily routine.", detail: "Compare feeders, fountains, litter care, carriers and comfort gear by the job you need done." },
    homeoffice: { title: "Find the right fit for your home office.", detail: "Compare desks, chairs, displays and call equipment. Check your space and connections before choosing." },
    baby: { title: "Find baby gear for your daily routine.", detail: "Compare feeding, sleep and travel gear by fit, cleaning effort and the model’s stated use limits." },
    network: { title: "Find the right equipment for your network.", detail: "Compare Wi-Fi, wired connections and backup power by your layout and devices." },
    smarthome: { title: "Choose smart-home gear that fits your home.", detail: "Compare locks, cameras, climate controls and automation gear by installation, compatibility and ongoing cost." },
  }[site.key];
  return <RoomCover site={site} {...copy}/>;
}

export function TrustBar() {
  const items = [
    { icon: Search, label: "Independent, research-backed buying guidance" },
    { icon: Scale, label: "Exact model, compatibility, and retailer checks" },
    { icon: ShieldCheck, label: "Affiliate links clearly disclosed" },
  ];

  return (
    <div className="border-b border-[var(--border)] bg-white">
      <div className="shell grid gap-3 py-4 sm:grid-cols-3">
        {items.map((item) => (
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--muted)]" key={item.label}>
            <item.icon aria-hidden="true" className="text-[var(--brand)]" size={18} />
            {item.label}
          </div>
        ))}
      </div>
    </div>
  );
}

export function DecisionModules({ modules }: { modules: SiteDecisionModule[] }) {
  if (!modules.length) return null;

  return (
    <section className="section bg-white" aria-labelledby="decision-modules-heading">
      <div className="shell">
        <div className="max-w-3xl">
          <p className="eyebrow">Explore a complete setup</p>
          <h2 className="mt-3 text-3xl font-black sm:text-4xl" id="decision-modules-heading">Plan the parts that need to work together</h2>
          <p className="mt-4 leading-8 text-[var(--muted)]">
            Check the space, connections and care routine for the setup you have in mind.
          </p>
        </div>
        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          {modules.map((module) => (
            <article className="panel p-6" key={module.slug}>
              <p className="eyebrow">{module.eyebrow}</p>
              <h3 className="mt-3 text-2xl font-black">{module.title}</h3>
              <p className="mt-3 leading-7 text-[var(--muted)]">{module.description}</p>
              <nav className="mt-6" aria-label={`${module.title} buying paths`}>
                <ul className="grid gap-3">
                  {module.links.map((link) => (
                    <li key={link.href}>
                      <Link className="block rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-4 transition hover:border-[var(--brand)] hover:bg-white" href={link.href}>
                        <span className="flex items-start justify-between gap-3 font-bold text-[var(--brand-strong)]">
                          <span>{link.label}</span>
                          <span aria-hidden="true">→</span>
                        </span>
                        <span className="mt-1 block text-sm leading-6 text-[var(--muted)]">{link.note}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const purchase = catalogPurchases(product.site, shoppingChoicesForSite(product.site))[`${product.site}:${product.slug}`];
  const displayName = product.name;
  const displayImage = editorialImageForDisplay(hasRejectedListingIdentity(product) ? product.image : product.amazonImage ?? product.image);
  const isDiagram = displayImage.split(/[?#]/)[0].endsWith(".svg") && Boolean(product.imageAlt?.startsWith("Editorial "));
  const showImage = Boolean(displayImage) && (isDiagram || !isEditorialCategoryImage(displayImage));

  return (
    <article className="panel overflow-hidden">
      {showImage ? <Link className="relative block h-52 w-full bg-white" href={`/reviews/${product.slug}`}>
        <Image className="object-contain p-4" src={displayImage} alt={editorialImageAlt(displayImage, product.imageAlt ?? displayName)} fill sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw" />
        {isDiagram ? <span className="absolute bottom-2 left-3 rounded bg-white px-2 py-1 text-xs font-semibold">Fit diagram</span> : null}
      </Link> : <Link className="flex min-h-40 flex-col justify-center border-b border-[var(--border)] bg-[var(--surface-muted)] p-5" href={`/reviews/${product.slug}`}>
        <span className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">{product.brand}</span>
        <span className="mt-2 text-xl font-black leading-snug">{displayName}</span>
        <span className="mt-3 text-xs font-semibold text-[var(--muted)]">Model guide</span>
      </Link>}
      <div className="p-5">
        <div>
          <p className="text-xs font-bold uppercase text-[var(--muted)]">{product.brand}</p>
          <h3 className="mt-1 text-xl font-bold"><Link href={`/reviews/${product.slug}`}>{displayName}</Link></h3>
        </div>
        <p className="mt-3 leading-7 text-[var(--muted)]">{buyerFacingSummary(product.summary)}</p>
        <p className="mt-3 text-sm font-semibold text-[var(--brand-strong)]">Best for: {product.bestFor}</p>
        <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Main caution: {product.cons[0]}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {purchase && product.offers.some(o => o.url === purchase.offer.url) ? <AffiliateButton {...purchase} position="roundup-card" appearance="card" resolveCreatorsListing={false} /> : null}
          <Link className="button-secondary" href={`/reviews/${product.slug}`}>
            Compare fit and trade-offs
            <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function RoundupCard({ roundup }: { roundup: Roundup }) {
  return (
    <Link className="panel block p-5 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow)]" href={`/best/${roundup.slug}`}>
      <p className="eyebrow">{roundup.category}</p>
      <h3 className="mt-3 text-xl font-bold">{roundup.title}</h3>
      <p className="mt-3 leading-7 text-[var(--muted)]">{roundup.dek}</p>
      <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[var(--brand-strong)]">
        Compare picks
        <ArrowRight aria-hidden="true" size={16} />
      </span>
    </Link>
  );
}

export function MethodologyList({ items }: { items: string[] }) {
  return (
    <div className="panel p-5">
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <CheckCircle2 aria-hidden="true" className="text-[var(--brand)]" size={20} />
        How we evaluate
      </h2>
      <ul className="mt-4 space-y-3 text-[var(--muted)]">
        {items.map((item) => (
          <li className="flex gap-2" key={item}>
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand)]" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
