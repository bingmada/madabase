import { Baby, House, Laptop, PawPrint, Wifi } from "lucide-react";
import { BrandLink } from "./BrandLink";
import { setups } from "./catalog";
import { hrefFor, publication, type Setup } from "./model";
import { rooms } from "../studio-rooms";

const symbols = { network: Wifi, smarthome: House, homeoffice: Laptop, pet: PawPrint, baby: Baby };
function Tile({ item, here }: { item: Setup; here?: string }) {
  const room = publication(item.site);
  const Icon = symbols[room.id];
  return <article className="su-tile" data-room={item.site}>
    <a className="su-target" href={hrefFor(item, here)}>
      <span className="su-tag"><Icon size={18} aria-hidden="true" />{room.title}<span aria-hidden="true">↗</span></span>
      <strong>{item.title}</strong>
    </a>
    {here && <div className="su-shortcuts">{item.options.map(o =>
      <div key={o.url}><span>{o.condition}</span><BrandLink choice={o} /></div>)}</div>}
  </article>;
}

export function SetupEntry({ site, category }: { site?: string; category?: string }) {
  if (!setups.length) return null;
  const pool = setups.filter(s => (!site || s.site === site) && (!category || s.category === category));
  if (!pool.length) return null;
  const featured = site ? pool.slice(0, 2) : rooms.flatMap(r => pool.filter(x => x.site === r.id).slice(0, 1));
  return <section className="su su-entry" aria-label="Setup finder">
    <div className="su-line">
      <h2>{site ? "Which setup fits?" : "Choose a project"}</h2>
      <a href={category ? "/setups#category-" + category : "/setups"}>Explore {pool.length} {pool.length === 1 ? "setup" : "setups"} →</a>
    </div>
    <div className={site ? "su-grid" : "su-rooms"}>
      {featured.map(item => <Tile key={item.id} item={item} here={site} />)}
    </div>
    {site && <small>Model links open the manufacturer’s page. Select a project to compare fit and limits.</small>}
  </section>;
}

export function GuideEntry({ site, slug }: { site: string; slug: string }) {
  const matching = setups.filter(s => s.site === site && s.guide === "/guides/" + slug);
  return matching.map(item => <aside key={item.id} aria-label="Related setup" className="su su-context">
    <Tile item={item} here={site} /><p><strong>Before ordering</strong> · {item.skip}</p>
  </aside>);
}

export function SetupResults({ items, here }: { items: Setup[]; here?: string }) {
  if (!items.length) return null;
  return <section className="su su-results" aria-label="Matching setups">
    {items.map(item => <article key={item.id}>
      <a href={hrefFor(item, here)}>{publication(item.site).title} · <strong>{item.title}</strong> →</a>
      <div className="su-links">{item.options.map(o => <BrandLink choice={o} key={o.url} />)}</div>
    </article>)}
  </section>;
}
