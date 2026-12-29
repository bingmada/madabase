import { extraModels } from "../../shared/setups/catalog";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, ArrowLeft } from "lucide-react";
import { rooms, mainUrl } from "../../shared/studio-rooms";
import type { SiteConfig } from "@/lib/sites";
import { shoppingChoicesForSite } from "@/lib/shopping-catalog";
import { siteGuides } from "@/lib/content";
import { catalogPurchases } from "@/lib/catalog-purchase";
import { scenes } from "../../shared/room-data";
import { RoomShowcase } from "./RoomShowcase";

export function RoomCover({
  site,
  title,
  detail,
}: {
  site: SiteConfig;
  title: string;
  detail: string;
}) {
  const room = rooms.find((r) => r.id === site.key)!;
  const scene = scenes[site.key];
  const choices = shoppingChoicesForSite(site.key);
  const purchases = catalogPurchases(site.key, choices);
  const spots = scene.spots.flatMap(([slug, x, y, label, name, fit]) => {
    const id = site.key + ":" + slug;
    const choice = choices.find((c) => c.id === id);
    const purchase = purchases[id];
    return choice && purchase
      ? [{ x, y, label, name, fit, href: choice.href, purchase }]
      : [];
  });
  const network = site.key === "network";
  return (
    <section className="roomShop st-wrap">
      <div className="shopTitle">
        <div>
          <a className="backRooms st-meta" href={mainUrl + "/#categories"}>
            <ArrowLeft />
            All rooms <span className="spotZone">/ {scene.zone}</span>
          </a>
          <div className="roomName">
            {room.title}
            <span className="st-dot">.</span>
          </div>
        </div>
        <a className="st-textLink viewGear" href="#choose-products">
          All {choices.length + extraModels(site.key).length} models <ArrowDown size={18} />
        </a>
      </div>
      <RoomShowcase
        image={`/studio/${room.id}.webp`}
        zone={scene.zone}
        spots={spots}
      />
      <div className="st-links"><Link href="/setups">Find a setup →</Link><a href="#choose-products">Filter &amp; compare ↓</a><a href="#guides">Troubleshoot ↓</a>
        {network&&<Link href="/guides/deco-be63-ethernet-backhaul-setup#port-plan">Draw a LAN plan →</Link>}
        {site.key==="smarthome"&&<Link href="/guides/matter-controller-vs-thread-border-router#platform-plan">Check your hub →</Link>}
      </div>
      <nav aria-label="Questions to check before buying" className="helpRail">
        {scene.resources.map(([label, question, path, hint]) => (
          <Link href={path} key={path}>
            <span className="st-meta">{label}</span>
            <strong>
              {question}
              <ArrowUpRight aria-hidden />
            </strong>
            <p>{hint}</p>
          </Link>
        ))}
      </nav>
      <div className="roomFocus">
        <h1>{title}</h1>
        <p>{detail}</p>
        <nav
          aria-label={`Browse ${room.title} categories`}
          className="st-links"
        >
          {network && (
            <>
              <a href="#network-tasks">Troubleshoot →</a>
              <Link href="/compatibility">All compatibility checks →</Link>
            </>
          )}
          {site.categories.map((c) => (
            <a href={`/categories/${c.slug}`} key={c.slug}>
              {c.name} →
            </a>
          ))}
          <a href="#tools">Planning tools →</a>
          <a href="#guides">Guides →</a>
        </nav>
      </div>
    </section>
  );
}

export function RoomJournal({ site }: { site: SiteConfig }) {
  const latest = siteGuides(site.key)
    .filter(
      (g) =>
        !g.discoveryExcluded &&
        !g.sitemapExcluded &&
        g.publicationStatus !== "draft" &&
        g.updatedAt &&
        Number.isFinite(Date.parse(g.updatedAt)),
    )
    .sort((a, b) => Date.parse(b.updatedAt!) - Date.parse(a.updatedAt!))
    .slice(0, 3);
  const next =
    rooms[(rooms.findIndex((r) => r.id === site.key) + 1) % rooms.length];
  return (
    <section className="st-wrap roomJournal" aria-label="More to explore">
      {latest.length > 0 && (
        <>
          <h2>
            Recently updated<span className="st-dot">.</span>
          </h2>
          <div className="helpRail">
            {latest.map((g) => (
              <Link href={`/guides/${g.slug}`} key={g.slug}>
                <span className="st-meta">{g.updatedAt}</span>
                <strong>
                  {g.title}
                  <ArrowUpRight aria-hidden />
                </strong>
                <p>{g.dek}</p>
              </Link>
            ))}
          </div>
        </>
      )}
      <a className="roomNext" href={next.url}>
        <Image
          src={`/studio/${next.id}.webp`}
          width={1672}
          height={941}
          unoptimized
          alt=""
        />
        <span>Next room</span>
        <strong>
          {next.title} <ArrowRight aria-hidden />
        </strong>
      </a>
    </section>
  );
}
