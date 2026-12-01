"use client";
import { useId, useState } from "react";
import { searchContent, type SearchEntry } from "../../shared/content-search";
import { entryTopic, topicsForSite } from "@/lib/discovery-topics";
import { SearchResultLink } from "../../shared/SearchControls";

export function CategoryBrowser({ entries, site }: { entries: SearchEntry[]; site: string }) {
  const headingId = useId();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("");
  const [topic, setTopic] = useState("");
  const [limit, setLimit] = useState(12);
  const results = searchContent(entries, query, { kind }).filter((entry) => !topic || entryTopic(entry) === topic);
  const topics = topicsForSite(site).filter(item => entries.some(entry => entryTopic(entry) === item.id));
  const kindLabels: Record<string, string> = { guide: "Guide", product: "Model guide", comparison: "Comparison", tool: "Tool", topic: "Compatibility reference" };
  return (
    <section className="compat-panel" aria-labelledby={headingId}>
      <p className="eyebrow">Reference library</p>
      <h2 id={headingId}>Guides, setup help &amp; model references</h2>
      <p>Looking for cleaning instructions, fit checks or a specific question? Search the reading library here. Use the model selector above to build a product comparison.</p>
      <div className="compat-form" onChange={() => setLimit(12)}>
        <label><span>Search guides and model references</span><input type="search" maxLength={120} value={query} placeholder="Model name or question" onChange={event => setQuery(event.target.value)} /></label>
        <label><span>Page type</span><select value={kind} onChange={event => setKind(event.target.value)}><option value="">All page types</option><option value="guide">Guides</option><option value="product">Model guides</option><option value="comparison">Comparisons</option><option value="tool">Tools</option><option value="topic">Compatibility references</option></select></label>
        {topics.length ? <label><span>Guide topic</span><select value={topic} onChange={event => setTopic(event.target.value)}><option value="">All topics</option>{topics.map(item => <option value={item.id} key={item.id}>{item.label}</option>)}{entries.some(entry => entryTopic(entry) === "other") ? <option value="other">Other questions</option> : null}</select></label> : null}
      </div>
      <p role="status" className="mt-4">{results.length} matching {results.length === 1 ? "page" : "pages"}</p>
      <ul className="category-browser-results">{results.slice(0, limit).map(entry => <li key={entry.href}><SearchResultLink href={entry.href}>{entry.title}</SearchResultLink><span className="evidence-note"> — {kindLabels[entry.kind] ?? entry.kind}</span></li>)}</ul>
      {results.length > limit ? <button className="button-secondary mt-4" type="button" onClick={() => setLimit(limit + 12)}>Show more pages</button> : null}
      {!results.length ? <p>Try fewer filters or the model number alone. A missing model does not establish compatibility.</p> : null}
    </section>
  );
}
