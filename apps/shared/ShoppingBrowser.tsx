"use client";
import { useState } from "react";
import Image from "next/image";
import { filterShoppingChoices, shoppingAttributeLabels, shoppingSiteNames, type ShoppingChoice } from "./shopping";

export function ShoppingBrowser({ choices, title = "Find the right model", initialSite = "", compact = false }: {
  choices: ShoppingChoice[]; title?: string; initialSite?: string; compact?: boolean;
}) {
  const [site, setSite] = useState(initialSite);
  const [task, setTask] = useState("");
  const [query, setQuery] = useState("");
  const [requirement, setRequirement] = useState("");
  const [band, setBand] = useState("");
  const [limit, setLimit] = useState(compact ? 6 : 9);
  const [selected, setSelected] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const scoped = choices.filter(c => !site || c.site === site);
  const tasks = [...new Map(scoped.map(c => [c.task, c.taskLabel])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const availableRequirements = [...new Map(scoped.filter(c => !task || c.task === task).flatMap(c => c.requirements.map(r => [r.id, r.label] as const))).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const results = filterShoppingChoices(choices, { site, task, query, priceBand: band, requirement });
  const compared = selected.flatMap(id => choices.find(c => c.id === id) ?? []);
  const resetLimit = () => setLimit(compact ? 6 : 9);
  function toggle(choice: ShoppingChoice) {
    if (selected.includes(choice.id)) { setSelected(selected.filter(id => id !== choice.id)); setNotice(""); }
    else if (selected.length < 3) { setSelected([...selected, choice.id]); setNotice(""); }
    else setNotice("Your comparison has three models. Remove one to add another.");
  }
  return <section className="shop-browser" id="choose-products" aria-label={title}>
    <header className="shop-heading"><div><p className="shop-eyebrow">Choose by the job</p><h2>{title}</h2><p>Start with what you need, then compare the models and their limits.</p></div><a className="shop-text-link" href="#model-comparison">Your comparison ({compared.length}) ↓</a></header>
    <div className="shop-filters">
      {!initialSite ? <label>Shop category<select value={site} onChange={e => { setSite(e.target.value); setTask(""); setRequirement(""); resetLimit(); }}><option value="">All categories</option>{Object.entries(shoppingSiteNames).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label> : null}
      <label>What do you need?<select value={task} onChange={e => { setTask(e.target.value); setRequirement(""); resetLimit(); }}><option value="">All uses</option>{tasks.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <label>Brand or model<input type="search" value={query} maxLength={120} onChange={e => { setQuery(e.target.value); resetLimit(); }} placeholder="e.g. Deco BE63, Momcozy D8" /></label>
      {availableRequirements.length ? <label>Specific requirement<select value={requirement} onChange={e => { setRequirement(e.target.value); resetLimit(); }}><option value="">Any documented option</option>{availableRequirements.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label> : null}
      <label>Price tier<select value={band} onChange={e => { setBand(e.target.value); resetLimit(); }}><option value="">All tiers</option>{["$", "$$", "$$$", "$$$$"].map(value => <option key={value}>{value}</option>)}</select></label>
    </div>
    <div className="shop-result-note"><p role="status">{results.length} {results.length === 1 ? "model" : "models"}{task ? ` · ${tasks.find(([id]) => id === task)?.[1]}` : ""}</p><p>Requirement filters use recorded specifications, with limits in each guide. Price tiers are not live quotes; retailer links do not confirm stock.</p></div>
    {!results.length ? <div className="shop-empty"><h3>No documented match for these filters</h3><p>Try another task or fewer filters. Requirement filters include only recorded specifications. A missing model does not mean it is incompatible.</p><button type="button" onClick={() => { setTask(""); setRequirement(""); setBand(""); setQuery(""); resetLimit(); }}>Clear task and model filters</button></div> : null}
    <div className="shop-grid">{results.slice(0, limit).map(choice => <article className="shop-card" key={choice.id}>
      {choice.image ? <a href={choice.href} className="shop-model-image"><Image src={choice.image.src} alt={choice.image.alt} unoptimized={choice.image.src.startsWith("https://")} width={440} height={240} sizes="(min-width:1000px) 340px, (min-width:700px) 46vw, 90vw" />{choice.image.role === "diagram" ? <span>Fit diagram</span> : null}</a> : <div className="shop-model-identity"><span>{choice.brand}</span><p>{choice.name}</p><small>{choice.taskLabel}</small></div>}
      <div className="shop-card-body"><p className="shop-eyebrow">{shoppingSiteNames[choice.site]} · {choice.priceBand}</p><h3><a href={choice.href}>{choice.name}</a></h3><p className="shop-card-fit">{choice.bestFor}</p><dl><div><dt>Check first</dt><dd>{choice.caution || choice.purchaseCheck}</dd></div>{requirement ? choice.requirements.filter(r => r.id === requirement).map(r => <div key={r.id}><dt>{r.label}</dt><dd>{r.field}: {r.value}</dd></div>) : null}{choice.attributes.slice(0, 2).map(attribute => <div key={attribute.key}><dt>{attribute.label}</dt><dd>{attribute.value}</dd></div>)}</dl>
      {!choice.retailerLinkProvided ? <p className="shop-held">Original retailer link paused · reference and separately named options in the model guide.</p> : null}
      <div className="shop-card-actions"><label className="shop-compare-check"><input type="checkbox" checked={selected.includes(choice.id)} onChange={() => toggle(choice)} /> Add to comparison</label><a href={choice.href}>View model &amp; buying checks →</a></div></div>
    </article>)}</div>
    {results.length > limit ? <button className="shop-more" type="button" onClick={() => setLimit(limit + 9)}>Show more models</button> : null}
    <p role="status" className="shop-selection-notice">{notice}</p>
    <section id="model-comparison" className="shop-comparison" aria-label="Your model comparison">
      <div className="shop-heading"><div><p className="shop-eyebrow">Your shortlist</p><h2>Compare the details that change the choice</h2></div>{compared.length ? <button type="button" onClick={() => { setSelected([]); setNotice(""); }}>Clear comparison</button> : null}</div>
      {!compared.length ? <p>Select up to three models above. Their fit checks and documented details will appear side by side.</p> : <>
        {new Set(compared.map(c => c.task)).size > 1 ? <p className="shop-comparison-note">These models do different jobs. Compare the task first; their capacity and feature counts are not equivalent.</p> : null}
        <p className="shop-table-hint">Swipe the table sideways to see every selected model.</p>
        <div className="shop-table-wrap" tabIndex={0} aria-label="Model comparison, scroll horizontally if needed"><table><thead><tr><th scope="col">What matters</th>{compared.map(c => <th scope="col" key={c.id}><a href={c.href}>{c.name}</a><button type="button" aria-label={`Remove ${c.name} from comparison`} onClick={() => { setSelected(selected.filter(id => id !== c.id)); setNotice(""); }}>Remove</button></th>)}</tr></thead><tbody>
          <tr><th scope="row">Intended use</th>{compared.map(c => <td key={c.id}>{c.bestFor}</td>)}</tr>
          <tr><th scope="row">Check before choosing</th>{compared.map(c => <td key={c.id}>{c.purchaseCheck || c.caution}</td>)}</tr>
          {Object.entries(shoppingAttributeLabels).filter(([key]) => compared.some(c => c.attributes.some(a => a.key === key))).map(([key, label]) => <tr key={key}><th scope="row">{label}</th>{compared.map(c => <td key={c.id}>{c.attributes.find(a => a.key === key)?.value || "Not established in this model’s guide"}</td>)}</tr>)}
          <tr><th scope="row">Price tier</th>{compared.map(c => <td key={c.id}>{c.priceBand} · compare current seller totals separately</td>)}</tr>
          <tr><th scope="row">Evidence &amp; buying route</th>{compared.map(c => <td key={c.id}><a className="shop-text-link" href={c.href}>{c.retailerLinkProvided ? "Read the evidence and retailer checks →" : "Read the reference and separate options →"}</a><p>{c.revisedAt ? `Guide revised ${c.revisedAt}.` : "See the guide’s source dates."} Source dates and any testing limits are recorded in the guide.</p></td>)}</tr>
        </tbody></table></div>
      </>}
    </section>
  </section>;
}
