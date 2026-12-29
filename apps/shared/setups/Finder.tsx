"use client";
import { useEffect, useState } from "react";
import { Check, ChevronDown, Link2, Search } from "lucide-react";
import { rooms } from "../studio-rooms";
import { ProjectTools } from "./ProjectTools";
import { BrandLink, Disclosure } from "./BrandLink";
import { hrefFor, matches, matchSetup, publication, topicName, type Overview, type Setup, type Topic } from "./model";

const introductions: Record<string, [string, string]> = {
  network: ["Where does the connection slow down?", "Follow the cable back to the router. Count powered ports, estimate a file transfer or size a camera archive."],
  homeoffice: ["Make room for the work.", "Start with the ports on your laptop, the screens you need and the space your mouse actually uses."],
  smarthome: ["Walk through the house.", "A door swings across the picture. A light goes out while you read. Pick the moment that needs fixing."],
  pet: ["A day with your pet.", "Breakfast, a wet patch beside the fountain, a lead that’s too long at the crossing. Start with what you noticed."],
  baby: ["Between the sink and the stroller.", "Bring the tray dimensions, the stroller model or a list of the pump parts that never quite fit."],
};

function Compare({ item }: { item: Setup }) {
  const [focus, setFocus] = useState(-1);
  const [share, setShare] = useState("");
  const focused = focus >= 0;
  async function copy() {
    const url = new URL("/setups#" + item.id, window.location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setShare("Copied");
    } catch {
      setShare(url);
    }
  }
  return <article className="su-case" id={item.id} data-room={item.site} tabIndex={-1}>
    <div className="su-line">
      <span className="su-tag">{topicName(item.category)}</span>
      <button className="su-share" onClick={copy} aria-label={"Copy link to " + item.title}>
        <Link2 size={16} aria-hidden="true" /><span aria-live="polite">{share === "Copied" ? share : "Copy link"}</span>
      </button>
    </div>
    {share.startsWith("http") && <input aria-label="Copy this setup URL" readOnly onFocus={e => e.currentTarget.select()} value={share} />}
    <h2>{item.title}</h2>
    <p>{item.check}</p>

    {item.question && <h3>{item.question}</h3>}
    <div role="group" aria-label={"Choose a priority for " + item.title} className="su-filter">
      {item.options.map((o, i) => <button key={o.url} aria-pressed={focus === i}
        onClick={() => setFocus(i === focus ? -1 : i)}>{o.condition}</button>)}
      {focused && <button onClick={() => setFocus(-1)}>Clear selection</button>}
    </div>
    <div className="su-grid" id={"options-" + item.id}>
      {item.options.map((o, i) => <div className="su-option" key={o.url} data-selected={focus === i}>
        {focus === i && <span className="su-tag"><Check size={16} aria-hidden="true" />{o.condition}</span>}
        <h3>{o.name}</h3>
        <BrandLink choice={o} position="project" />
        <p>{o.detail}</p>
      </div>)}
    </div>
    <ProjectTools item={item} />
    <p className="su-skip">{item.skip}</p>
    <div className="su-notes">
      <a href="#project-filters" onClick={e => {
        e.preventDefault();
        const filters = document.getElementById("project-filters");
        filters?.focus({ preventScroll: true });
        filters?.scrollIntoView({ block: "start" });
      }}>↑ Project filters</a>
      <a href={item.guide}>{item.guideTitle} →</a>
      {item.safety && <a href={item.safety}>CPSC recall and remedy ↗</a>}
      {item.source && <a href={item.source}>{item.source.includes("cpsc.gov") ? "CPSC water safety" :
        item.source.includes("hygiene") ? "CDC cleaning guidance" : "CDC mealtime safety"} ↗</a>}
      {item.next && <a href={hrefFor(item.next, item.site)}>Related · {item.next.title} →</a>}
    </div>
  </article>;
}

type Props = { directory: Topic[]; site?: string; cases?: Setup[]; index?: Overview[] };

export function Finder({ directory, site, cases = [], index = [] }: Props) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [target, setTarget] = useState("");
  const categories = [...new Set([...cases, ...directory].map(t => t.category))].sort();
  const filters = site ? categories : rooms.map(r => r.id);
  useEffect(() => {
    const restore = () => {
      const key = location.hash.slice(1);
      const category = key.startsWith("category-") && key.slice(9);
      if (key.startsWith("options-") || key === "guide-topics" || key === "project-filters") return;
      setQuery("");
      setFilter(category && directory.some(d => d.category === category) ? category : "");
      setTarget(key);
    };
    restore();
    window.addEventListener("hashchange", restore);
    return () => window.removeEventListener("hashchange", restore);
  }, [directory]);
  useEffect(() => {
    if (!target) return;
    const anchor = document.getElementById(target);
    if (anchor && anchor.classList.contains("su-case")) {
      anchor.focus({ preventScroll: true });
      anchor.scrollIntoView({ block: "start" });
    }
  }, [target]);
  function clearAnchor() {
    if (location.hash) history.replaceState(history.state, "", location.pathname + location.search);
    setTarget("");
  }
  function choose(value: string) {
    clearAnchor();
    setFilter(value);
    if (value && site) history.replaceState(history.state, "", "#category-" + value);
  }
  const inScope = (item: Topic) => !filter || (site ? item.category : item.site) === filter;
  const shown = cases.filter(x => inScope(x) && matchSetup(x, query));
  const links = index.filter(x => inScope(x) && matches(x, query, x.options.map(o => o.name)));
  const topics = directory.filter(x => inScope(x) && matches(x, query));
  const count = shown.length + links.length;
  const finderTitle = site ? publication(site).title : "All five publications";
  return <main className="shell su su-finder">
    <header>
      <span className="su-tag">Setup finder · {finderTitle}</span>
      <h1>{site ? introductions[site][0] : "Start with your space."}</h1>
      <p>{site ? introductions[site][1] :
        "Find a project across the house, compare models or go straight to a buying guide."}</p>
      <a className="su-to-products" href="/#choose-products">Compare models side by side →</a>
      <Disclosure />
      {site && shown.length > 0 && <a className="su-to-products" href={"#options-" + shown[0].id}>Compare shopping options ↓</a>}
    </header>
    <div className="su-controls" id="project-filters" tabIndex={-1}>
      <label><Search size={21} aria-hidden="true" />
        <input type="search" aria-label="Find projects, models and guide topics" value={query} maxLength={120}
          placeholder="Search projects or models" onChange={e => {clearAnchor(); setQuery(e.target.value);}} />
      </label>
      <div className="su-filter" role="group" aria-label={site ? "Filter by category" : "Filter by publication"}>
        <button aria-pressed={!filter} onClick={() => choose("")}>All</button>
        {filters.map(id => <button key={id} aria-pressed={id === filter} onClick={() => choose(id)}>
          {site ? topicName(id) : publication(id).title}
        </button>)}
      </div>
      <div className="su-line">
        <span role="status">{count} {count === 1 ? "project" : "projects"} · {topics.length} guide {topics.length === 1 ? "topic" : "topics"}</span>
        {topics.length > 0 && <a href="#guide-topics" onClick={e => {
          e.preventDefault();
          document.getElementById("guide-topics")?.focus();
        }}>Browse guides ↓</a>}
        {(filter || query) && <button onClick={() => { choose(""); setQuery(""); }}>Clear filters</button>}
      </div>
    </div>
    {!count && !topics.length && <p>Try a shorter model name or remove a filter. A missing model leaves compatibility unverified.</p>}
    {!!links.length && <div className="su-projects">
      {links.map(item => <article key={item.id} className="su-tile" data-room={item.site}>
        <a href={hrefFor(item)}><span className="su-tag">{publication(item.site).title} ↗</span><h2>{item.title}</h2></a>
        <div className="su-links">{item.options.map(o => <BrandLink choice={o} key={o.url} position="finder" />)}</div>
      </article>)}
    </div>}
    {shown.length > 1 && <details className="su-directory" key={filter + "|" + query}>
      <summary>Jump to a project ({shown.length}) <ChevronDown size={18} aria-hidden="true" /></summary>
      <nav className="su-jump" aria-label="Jump to project">
      {shown.map((item, i) => <a href={"#" + item.id} key={item.id} onClick={e => {
          if (!e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey) {
            const menu = e.currentTarget.closest("details");
            if (menu) menu.open = false;
          }
        }}>
        <span>{String(i + 1).padStart(2, "0")}</span>{item.title}</a>)}
    </nav></details>}
    {shown.map(item => <Compare key={item.id} item={item} />)}
    {!!topics.length && <section className="su-topics" id="guide-topics" tabIndex={-1}>
      <h2>Buying guides by topic</h2>
      {rooms.map(room => {
        const group = topics.filter(x => x.site === room.id);
        return group.length ? <details key={room.id} open={!!site || !!filter || !!query}>
          <summary>{room.title} · {group.length}<ChevronDown size={18} aria-hidden="true" /></summary>
          <div>{group.map(x => <a key={x.guide} href={site ? x.guide : new URL(x.guide, room.url).href}>{x.title} →</a>)}</div>
        </details> : null;
      })}
    </section>}
  </main>;
}
