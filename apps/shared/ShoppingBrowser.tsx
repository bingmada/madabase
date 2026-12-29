"use client";
import { projectChoice } from "./setups/project-choice";
import { hrefFor, matchModel, type ExtraModel } from "./setups/model";
import { BrandLink, Disclosure } from "./setups/BrandLink";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import {SaveModel} from "./StudioHeader";
import art from "./studio-art.json";
import {Baby,House,Monitor,PawPrint,Router} from "lucide-react";
import Image from "next/image";
import { emptyShoppingSelection, filterShoppingChoices, readShoppingSelection, shoppingComparisonRows, shoppingSelectionSearch, shoppingSiteNames, type ShoppingChoice, type ShoppingSelection } from "./shopping";
import { trackShopping } from "../../shared/shopping-analytics";

function ModelArt({choice}:{choice: ShoppingChoice}){
  const file=(art as Record<string,string>)[choice.id];
  const Icon=({homeoffice:Monitor,network:Router,baby:Baby,pet:PawPrint,smarthome:House})[choice.site]??House;
  return file?<><Image src={"/studio/"+file} fill alt="" unoptimized/><span>Room illustration</span></>:<>
    <div className="st-schematic"><div className="st-orb"/><div className="st-part"><Icon/></div></div><span>{choice.taskLabel}</span>
  </>;
}

const noExtras: ExtraModel[] = [];
export function ShoppingBrowser({ extras = noExtras, choices, title = "Find the right model", initialSite = "", compact = false, renderPurchaseAction }: {
  extras?: ExtraModel[];
  choices: ShoppingChoice[]; title?: string; initialSite?: string; compact?: boolean;
  renderPurchaseAction?: (id:string, position:"catalog-card"|"catalog-comparison")=>ReactNode;
}) {
  const projects=useMemo(()=>extras.map(x=>({x,c:projectChoice(x,initialSite)})),[extras,initialSite]);
  const catalog=useMemo(()=>[...choices,...projects.map(p=>p.c)],[projects,choices]);
  const [selection,setSelection] = useState(() => emptyShoppingSelection(initialSite));
  const [restored,setRestored] = useState(false);
  const [limit,setLimit] = useState(compact ? 6 : 9);
  const [extraLimit,setExtraLimit] = useState(8);
  const [notice,setNotice] = useState("");
  const [shareLink,setShareLink] = useState("");
  const measuredQuery=useRef("");
  const region=useRef<HTMLElement>(null);
  const {site,task,query,requirement,priceBand:band,meshPack,meshTenGig,selected,differences} = selection;
  useEffect(() => {
    const restore = () => {
      let search=window.location.search;
      if(location.hash==="#choose-products"&&!new URLSearchParams(search).has("shop_task")&&!/[?&](shop_|compare=)/.test(search)){
        try{search=sessionStorage.getItem("mb-picker-"+location.pathname) || search;}catch{}
      }
      setSelection(readShoppingSelection(search,catalog,initialSite));setRestored(true);
    };
    restore();window.addEventListener("popstate",restore);
    return () => window.removeEventListener("popstate",restore);
  },[catalog,initialSite]);
  useEffect(() => {
    if(!restored)return;
    try{sessionStorage.setItem("mb-picker-"+location.pathname,shoppingSelectionSearch("",selection))}catch{}
    const next = shoppingSelectionSearch(window.location.search,selection);
    const url = `${window.location.pathname}${next ? `?${next}` : ""}${window.location.hash}`;
    if(url !== `${window.location.pathname}${window.location.search}${window.location.hash}`)window.history.replaceState(window.history.state,"",url);
    setShareLink("");
  },[selection,restored]);
  useEffect(()=>{
    let timer:ReturnType<typeof setTimeout>|undefined,visible=false;
    const start=()=>{clearTimeout(timer);if(visible&&document.visibilityState==="visible")timer=setTimeout(()=>trackShopping("shopping_view","browser"),1000);};
    const observer=new IntersectionObserver(entries=>{visible=entries.some(e=>e.intersectionRatio>=0.5);start();},{threshold:[0,0.5]});
    const controls=region.current?.querySelector(".shop-filters");if(controls)observer.observe(controls);
    document.addEventListener("visibilitychange",start);
    return()=>{clearTimeout(timer);observer.disconnect();document.removeEventListener("visibilitychange",start);};
  },[]);
  function change(values:Partial<ShoppingSelection>) {setSelection(previous=>({...previous,...values}));setExtraLimit(8);setLimit(compact?6:9);setShareLink("");}
  function filterEvent(field:string,value:string) {trackShopping("shopping_view","browser");trackShopping("shopping_filter",`${field}:${value||"all"}`);}
  function openModel(choice:ShoppingChoice,position:string) {trackShopping("shopping_view","browser");trackShopping("shopping_model_open",position,choice.id);}
  const scoped=catalog.filter(c=>!site||c.site===site);
  const tasks=[...new Map(scoped.map(c=>[c.task,c.taskLabel])).entries()].sort((a,b)=>a[1].localeCompare(b[1]));
  const availableRequirements=[...new Map(scoped.filter(c=>!task||c.task===task).flatMap(c=>c.requirements.map(r=>[r.id,r.label] as const))).entries()].sort((a,b)=>a[1].localeCompare(b[1]));
  const results=filterShoppingChoices(choices,{site,task,query,priceBand:band,requirement,meshPack,meshTenGig});
  const candidates=projects.filter(({x,c})=>(!site||x.site===site)&&(!task||c.task===task)&&
    (!requirement||c.requirements.some(r=>r.id===requirement))&&matchModel(x,query));
  const extra=band?[]:candidates;
  const compared=selected.flatMap(id=>catalog.find(c=>c.id===id)??[]);
  const allRows=shoppingComparisonRows(compared);
  const rows=allRows.filter(row=>!differences||compared.length<2||new Set(row.values).size>1);
  function toggle(choice:ShoppingChoice) {
    trackShopping("shopping_view","browser");
    if(selected.includes(choice.id)){change({selected:selected.filter(id=>id!==choice.id)});setNotice("");trackShopping("shopping_compare_remove","card",choice.id);}
    else if(selected.length<3){change({selected:[...selected,choice.id]});setNotice("");trackShopping("shopping_compare_add","card",choice.id);}
    else setNotice("Your comparison has three models. Remove one to add another.");
  }
  async function share() {
    const url=new URL(window.location.href);
    // Verification flags must never turn a reader's shared visit into QA traffic.
    for(const name of ["madabase-qa","madabase_qa","viewport-baseline"])url.searchParams.delete(name);
    for(const name of [...url.searchParams.keys()])if(name.startsWith("utm_")||["gclid","msclkid","fbclid"].includes(name))url.searchParams.delete(name);
    url.hash=compared.length?"model-comparison":"choose-products";
    try {await navigator.clipboard.writeText(url.href);setNotice("Selection link copied. It includes your filters and selected models.");}
    catch {setShareLink(url.href);setNotice("Copy the selection link below.");}
  }
  return <section ref={region} className="shop-browser" id="choose-products" aria-label={title}>
    <header className="shop-heading"><div><p className="shop-eyebrow">Choose by the job</p><h2>{title}</h2><p>Start with what you need, then compare the models and their limits.</p></div><a className="shop-text-link" href="#model-comparison">Your comparison ({compared.length}) ↓</a><a className="shop-text-link" href="#model-results">Results ↓</a></header>
    <div className="shop-filters">
      {!initialSite?<label>Shop category<select value={site} onChange={e=>{change({site:e.target.value,task:"",requirement:"",meshPack:"",meshTenGig:""});filterEvent("category",e.target.value);}}><option value="">All categories</option>{Object.entries(shoppingSiteNames).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>:null}
      <label>What do you need?<select value={task} onChange={e=>{change({task:e.target.value,requirement:"",meshPack:"",meshTenGig:""});filterEvent("task",e.target.value);}}><option value="">All uses</option>{tasks.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
      <label>Brand or model<input type="search" value={query} maxLength={120} onChange={e=>change({query:e.target.value})} onBlur={()=>{if(measuredQuery.current!==query.trim()){filterEvent("query",query.trim()?"entered":"cleared");measuredQuery.current=query.trim();}}} placeholder="Brand or model number" /></label>
      {availableRequirements.length?<label>Specific requirement<select value={requirement} onChange={e=>{change({requirement:e.target.value});filterEvent("requirement",e.target.value);}}><option value="">Any documented option</option>{availableRequirements.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>:null}
      {task==="mesh"?<>
        <label>Selected pack<select value={meshPack} onChange={e=>{change({meshPack:e.target.value});filterEvent("mesh-pack",e.target.value);}}><option value="">Any pack</option><option value="1">1 unit</option><option value="2">2 units</option><option value="3">3 units</option></select></label>
        <label>10GbE ports on main router<select value={meshTenGig} onChange={e=>{change({meshTenGig:e.target.value});filterEvent("mesh-10g",e.target.value);}}><option value="">Any documented port map</option><option value="1">At least 1</option><option value="2">At least 2 (WAN + another path)</option></select></label>
      </>:null}
      <label>Price tier<select value={band} onChange={e=>{change({priceBand:e.target.value});filterEvent("price",e.target.value);}}><option value="">All tiers</option>{["$","$$","$$$","$$$$"].map(value=><option key={value}>{value}</option>)}</select></label>
    </div>
    <div id="model-results" style={{scrollMarginTop:96}} className="shop-result-note"><p role="status">{results.length + extra.length} {results.length + extra.length===1?"model":"models"}{task?` · ${tasks.find(([id])=>id===task)?.[1]}`:""}</p><p>Price tiers are estimates. Project options have no verified tier.</p></div>
    {task==="mesh"?<p className="shop-mesh-note">Count WAN, node links and wired clients separately. Port filters omit unknown configurations; a port rate is not measured throughput. <a href="https://network.madabase.com/guides/deco-be63-vs-be67-vs-be85-buying-guide">See the port-path examples →</a></p>:null}
    {band && !!candidates.length && <p className="shop-mesh-note">{candidates.length} project {candidates.length===1?"option has":"options have"} no verified price tier. <button type="button" onClick={()=>{change({priceBand:""});filterEvent("price","");}}>Include unpriced options and all tiers</button></p>}
    {!!extra.length && <details className="su su-extra" open={!!query.trim()||!!task||!!requirement||!results.length}>
      <summary>{extra.length} {extra.length === 1 ? "model" : "models"} by project · Amazon US</summary>
      <Disclosure />
      <div className="su-projects">{extra.slice(0, extraLimit).map(({x,c}) => <article key={x.url}>
        <span className="su-tag">{x.condition}</span>
        <BrandLink choice={x} position="finder" />
        <label className="shop-compare-check"><input type="checkbox" checked={selected.includes(c.id)} onChange={()=>toggle(c)} /> Compare</label>
        <a onClick={()=>openModel(c,"card")} href={hrefFor(x, initialSite)}>{x.title} →</a>
      </article>)}</div>
      {extraLimit < extra.length && <button className="su-more" onClick={() => setExtraLimit(n => n + 12)}>Show more models ↓</button>}
    </details>}
    {!results.length && !extra.length?<div className="shop-empty"><h3>No documented match for these filters</h3><p>Try another task or fewer filters. A missing model does not establish incompatibility.</p><button type="button" onClick={()=>{change({task:"",requirement:"",priceBand:"",query:"",meshPack:"",meshTenGig:""});filterEvent("reset","all");}}>Clear task and model filters</button></div>:null}
    <div className="shop-grid">{results.slice(0,limit).map(choice=><article className="shop-card" key={choice.id}>
      <div className="st-art"><SaveModel href={choice.href} name={choice.name}/>{choice.image?<a href={choice.href} aria-label={choice.name} className="shop-model-image" onClick={()=>openModel(choice,"image")}><Image src={choice.image.src} alt={choice.image.alt} unoptimized={choice.image.src.startsWith("https://")} width={440} height={240} sizes="(min-width:1000px) 340px, (min-width:700px) 46vw, 90vw" />{choice.image.role==="diagram"?<span>Fit diagram</span>:null}</a>:<a className="shop-model-image st-illustration" href={choice.href} onClick={()=>openModel(choice,"image")} aria-label={choice.name}><ModelArt choice={choice}/></a>}</div>
      <div className="shop-card-body"><p className="shop-eyebrow">{shoppingSiteNames[choice.site]} · {choice.priceBand}</p><h3><a href={choice.href} onClick={()=>openModel(choice,"title")}>{choice.name}</a></h3><p className="shop-card-fit">{choice.bestFor}</p><dl><div><dt>Check first</dt><dd>{choice.caution||choice.purchaseCheck}</dd></div>{choice.mesh?<div><dt>Selected pack &amp; main router</dt><dd>{choice.mesh.pack?`${choice.mesh.pack} ${choice.mesh.pack===1?"unit":"units"}`:choice.mesh.packLabel??"Pack not established"} · {choice.mesh.ports}</dd></div>:null}{requirement?choice.requirements.filter(r=>r.id===requirement).map(r=><div key={r.id}><dt>{r.label}</dt><dd>{r.field}: {r.value}</dd></div>):null}</dl>
      {choice.attributes.length?<details className="shop-card-specs"><summary>Key specifications</summary><dl>{choice.attributes.slice(0,2).map(attribute=><div key={attribute.key}><dt>{attribute.label}</dt><dd>{attribute.value}</dd></div>)}</dl></details>:null}
      {!choice.retailerLinkProvided?<p className="shop-held">Reference model · no verified retailer link provided.</p>:null}
      <div className="shop-card-actions">{renderPurchaseAction?.(choice.id,"catalog-card")}<label className="shop-compare-check"><input type="checkbox" checked={selected.includes(choice.id)} onChange={()=>toggle(choice)} /> Add to comparison</label><a href={choice.href} onClick={()=>openModel(choice,"card")}>{choice.retailerLinkProvided?renderPurchaseAction?"View full guide →":"Model & buying options →":"Reference & alternatives →"}</a></div></div>
    </article>)}</div>
    {results.length>limit?<button className="shop-more" type="button" onClick={()=>{setLimit(limit+9);trackShopping("shopping_more","browser");}}>Show more models</button>:null}
    <section id="model-comparison" className="shop-comparison" aria-label="Your model comparison">
      <div className="shop-heading"><div><p className="shop-eyebrow">Your shortlist</p><h2>Compare the details that change the choice</h2></div><div className="shop-selection-actions"><button type="button" onClick={share}>Copy selection link</button>{compared.length?<button type="button" onClick={()=>{change({selected:[]});setNotice("");trackShopping("shopping_compare_clear","browser");}}>Clear comparison</button>:null}</div></div>
      <p role="status" className="shop-selection-notice">{notice}</p>
      {shareLink?<label className="shop-share-fallback">Selection link<input readOnly value={shareLink} onFocus={event=>event.target.select()} /></label>:null}
      {!compared.length?<p>Select up to three models above. The selection is kept in this page’s address so you can return or share it.</p>:<>
        {compared.length>1?<label className="shop-compare-check shop-differences"><input type="checkbox" checked={differences} onChange={e=>change({differences:e.target.checked})} /> Show differences only</label>:null}
        {new Set(compared.map(c=>c.task)).size>1?<p className="shop-comparison-note">These models do different jobs. Compare the task first; capacity and feature counts are not equivalent.</p>:null}
        <p className="shop-table-hint">Swipe sideways to compare models. The row labels stay in view.</p>
        <div className="shop-table-wrap" tabIndex={0} aria-label="Model comparison, scroll horizontally if needed"><table><thead><tr><th scope="col">What matters</th>{compared.map(c=><th scope="col" key={c.id}><a href={c.href} onClick={()=>openModel(c,"comparison")}>{c.name}</a><button type="button" aria-label={`Remove ${c.name} from comparison`} onClick={()=>{change({selected:selected.filter(id=>id!==c.id)});setNotice("");trackShopping("shopping_compare_remove","comparison",c.id);}}>Remove</button></th>)}</tr></thead><tbody>
          {rows.map(row=><tr key={row.key}><th scope="row">{row.label}</th>{row.values.map((value,index)=><td key={compared[index].id}>{value}</td>)}</tr>)}
          <tr><th scope="row">Details &amp; buying route</th>{compared.map(c=><td key={c.id}>{projects.some(p=>p.c.id===c.id)?<><Disclosure/><BrandLink choice={projects.find(p=>p.c.id===c.id)!.x} position="finder"/></>:renderPurchaseAction?.(c.id,"catalog-comparison")}<a className="shop-text-link" href={c.href} onClick={()=>openModel(c,"comparison")}>{c.retailerLinkProvided?renderPurchaseAction?"View full guide →":"Model & buying options →":"Reference & alternatives →"}</a><details className="shop-fit-details"><summary>Buying checks</summary><p>{c.purchaseCheck||c.caution}</p>{c.mesh?<p><a href={c.mesh.source} target="_blank" rel="noopener noreferrer">Port-map source</a> · checked {c.mesh.checkedAt}. This configuration’s documented ports; no throughput test.</p>:null}<p>{c.revisedAt?`Guide revised ${c.revisedAt}.`:"See the guide’s source dates."}</p></details></td>)}</tr>
        </tbody></table></div>
      </>}
    </section>
  </section>;
}
