import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { rooms, mainUrl, decoPath, tapoPath } from "../../shared/studio-rooms";
import type { SiteConfig } from "@/lib/sites";
import { shoppingChoicesForSite } from "@/lib/shopping-catalog";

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
  const network = site.key === "network";
  return (
    <section className="st-room-cover">
      <div
        className="st-room-image"
        style={{ backgroundImage: `url(/studio/${room.id}.webp)` }}
      />
      <div className="st-wrap st-room-inner">
        <a className="st-meta" href={mainUrl + "/#categories"}>
          All rooms <ArrowUpRight size={14} />
        </a>
        <div className="st-meta">
          {room.place} &nbsp; / &nbsp; {shoppingChoicesForSite(site.key).length}{" "}
          models
        </div>
        <div className="st-room-title">
          {room.title}
          <span className="st-dot">.</span>
        </div>
        <h1>{title}</h1>
        <p>{detail}</p>
        <div className="st-calls">
          <a className="st-action" href="#choose-products">
            Find &amp; compare models <ArrowDown size={18} />
          </a>
          <a
            className="st-textLink"
            href={network ? "#network-tasks" : "#guides"}
          >
            {network ? "Troubleshoot" : "Guides & setup help"}{" "}
            <ArrowRight size={17} />
          </a>
        </div>
        <nav
          aria-label={`Browse ${room.title} categories`}
          className="st-links"
        >
          {network && (
            <>
              <a href={decoPath}>Check Deco wiring →</a>
              <Link href="/compatibility">All compatibility checks →</Link>
            </>
          )}
          {site.key === "smarthome" && (
            <a href={tapoPath}>Compare Tapo P110M and P125M →</a>
          )}
          {site.categories.map((c) => (
            <a href={`/categories/${c.slug}`} key={c.slug}>
              {c.name} →
            </a>
          ))}
          {network && <a href="#guides">Guides →</a>}
        </nav>
      </div>
    </section>
  );
}
