"use client";
import {useEffect,useId,useRef,useState} from "react";
import {SearchResultLink} from "../../shared/SearchControls";
import type {LibraryResult} from "@/lib/library-search";

export function CategoryBrowser({initial,site,category=""}:{initial:LibraryResult;site:string;category?:string}) {
  const headingId=useId();
  const [query,setQuery]=useState(""),[kind,setKind]=useState(""),[topic,setTopic]=useState("");
  const [limit,setLimit]=useState(12),[result,setResult]=useState(initial),[loading,setLoading]=useState(false),[error,setError]=useState(false);
  const first=useRef(true);
  useEffect(()=>{
    if(first.current){first.current=false;return;}
    const controller=new AbortController();
    setLoading(true);setError(false);
    const timer=setTimeout(async()=>{
      const params=new URLSearchParams({site,category,q:query,kind,topic,limit:String(limit)});
      try {
        const response=await fetch(`/api/library?${params}`,{signal:controller.signal});
        if(!response.ok)throw new Error("Library unavailable");
        const data=await response.json() as LibraryResult;
        if(!controller.signal.aborted){setResult(data);setLoading(false);}
      } catch {if(!controller.signal.aborted){setError(true);setLoading(false);}}
    },query?220:0);
    return()=>{clearTimeout(timer);controller.abort();};
  },[site,category,query,kind,topic,limit]);
  const labels:Record<string,string>={guide:"Guide",product:"Model guide",comparison:"Comparison",tool:"Tool",topic:"Compatibility reference"};
  return <section className="compat-panel" aria-labelledby={headingId} aria-busy={loading}>
    <p className="eyebrow">Reference library</p><h2 id={headingId}>Guides, setup help &amp; model references</h2>
    <p>Find cleaning instructions, fit checks or a specific question. Use the model selector above to compare products.</p>
    <div className="compat-form">
      <label><span>Search guides and model references</span><input type="search" maxLength={120} value={query} placeholder="Model name or question" onChange={event=>{setQuery(event.target.value);setLimit(12);}} /></label>
      <label><span>Page type</span><select value={kind} onChange={event=>{setKind(event.target.value);setLimit(12);}}><option value="">All page types</option><option value="guide">Guides</option><option value="product">Model guides</option><option value="comparison">Comparisons</option><option value="tool">Tools</option><option value="topic">Compatibility references</option></select></label>
      {initial.topics.length?<label><span>Guide topic</span><select value={topic} onChange={event=>{setTopic(event.target.value);setLimit(12);}}><option value="">All topics</option>{initial.topics.map(item=><option value={item.id} key={item.id}>{item.label}</option>)}</select></label>:null}
    </div>
    <p role="status" className="mt-4">{loading?"Searching the library…":error?"The library could not be loaded. Try the search page below.":`${result.total} matching ${result.total===1?"page":"pages"}`}</p>
    <ul className="category-browser-results">{result.items.map(entry=><li key={entry.href}><SearchResultLink href={entry.href}>{entry.title}</SearchResultLink><span className="evidence-note"> — {labels[entry.kind]??entry.kind}</span></li>)}</ul>
    {!error&&result.total>result.items.length&&limit<300?<button className="button-secondary mt-4" type="button" disabled={loading} onClick={()=>setLimit(Math.min(300,limit+12))}>Show more pages</button>:null}
    {!loading&&!result.total?<p>Try fewer filters or the model number alone. A missing model does not establish compatibility.</p>:null}
    <p className="mt-4 text-sm"><a className="font-semibold underline" href={`/search${query?`?q=${encodeURIComponent(query)}`:""}`}>Open the complete search page →</a></p>
    <noscript><p>Use the search page and guide links to browse without interactive filters.</p></noscript>
  </section>;
}
