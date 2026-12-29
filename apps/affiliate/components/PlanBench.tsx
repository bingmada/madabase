"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {AffiliateButton} from "./AffiliateButton";

function usePlanAnchor(id:string) {
  useEffect(()=>{
    const reveal=()=>{
      const panel=document.getElementById(id);
      if(!panel||location.hash!=="#"+id)return;
      const more=panel.closest("details");
      if(more)more.open=true;
      requestAnimationFrame(()=>panel.scrollIntoView({block:"start"}));
    };
    reveal();window.addEventListener("hashchange",reveal);
    return ()=>window.removeEventListener("hashchange",reveal);
  },[id]);
}
export function CopyPlan({params,anchor}:{params:Record<string,string>;anchor:string}) {
  usePlanAnchor(anchor);
  const [fallback,setFallback]=useState(""),[copied,setCopied]=useState(false);
  const search=new URLSearchParams(params).toString();
  useEffect(()=>{setFallback("");setCopied(false)},[search]);
  async function copy(){
    const url=new URL(location.pathname,location.origin);
    url.search=search;
    url.searchParams.set("utm_source","reader");
    url.searchParams.set("utm_medium","referral");
    url.searchParams.set("utm_campaign",anchor);
    url.hash=anchor;
    try{await navigator.clipboard.writeText(url.href);setCopied(true)}catch{setFallback(url.href)}
  }
  return <div className="share-plan"><button type="button" onClick={copy}>{copied?"Link copied":"Copy this plan"}</button>
    <button type="button" onClick={()=>window.print()}>Print</button>
    {fallback&&<input aria-label="Shareable plan" readOnly value={fallback} onFocus={e=>e.target.select()}/>}</div>
}

const fields=[
  ["free","Unused router LAN ports",16,1],
  ["nodes","Wired satellites",12,2],
  ["wired","Other wired clients",48,1],
  ["poe","Additional PoE devices",32,0],
  ["watts","Total maximum PoE draw (W)",2400,0]
] as const;
export function PortBench(){
  const [n,setN]=useState<string[]>(fields.map(f=>String(f[3])));
  const [ok,setOk]=useState(false);
  useEffect(()=>{
    const q=new URLSearchParams(location.search);
    if(fields.every(([k,,max])=>/^\d{1,4}$/.test(q.get(k)??"")&&Number(q.get(k))<=max))
      setN(fields.map(([k])=>q.get(k)!));
  },[]);
  const [free,nodes,wired,poe,watts]=n.map(Number);
  const used=nodes+wired+poe,added=used-free;
  // One extra port on the router and one on the new switch form the uplink.
  const size=added>0?added+2:0;
  const valid=n.every((s,i)=>/^\d{1,4}$/.test(s)&&Number(s)<=fields[i][2]);
  const offer=valid&&ok&&free>0&&size>0&&size<=5&&poe===0;
  return <section id="port-plan" className="bench" aria-label="LAN port planner">
    <h2>Will one more room fit?</h2>
    <p>Start at the router’s LAN side, after WAN and existing connections. Each satellite gets its own cable in this layout. Count each new endpoint once.</p>
    <div className="bench-fields">{fields.map(([key,label,max],i)=>i===4&&!poe?null:
      <label key={key}>{label}<input type="number" min={0} max={max} step={1} value={n[i]} onChange={e=>{
        const next=[...n];next[i]=e.target.value;
        if(i===3&&!Number(next[i]))next[4]="0";
        setN(next);setOk(false);
      }}/></label>)}</div>
    {valid&&<div className="path-map"><span>Router<br/>{free} free</span><b aria-hidden>→</b>
      <span>{size?free?"Switch ≥ "+size+" ports":"Free a LAN port":"Direct LAN"}</span><b aria-hidden>→</b>
      <span>{used} new<br/>endpoints</span></div>}
    <div aria-live="polite">
    {!valid?<p>Enter a whole number in each range shown by the input.</p>:!size?<strong>No extra switch needed for port count. {free-used} spare.</strong>:
      !free?<p>Trace an occupied LAN cable first. Moving a compatible client to the switch will free the uplink. Recalculate with that port and client included.</p>:
      <p><strong>{added} more connection{added===1?"":"s"} than free ports.</strong> Keep {free-1} endpoint(s) on the router. The switch needs {size-1} downstream ports and one uplink.</p>}
    {valid&&poe>0&&<p>Allow {poe} powered ports. {watts?"The entered load is "+watts+" W. Include cable loss and any higher power allocation.":"Check the maximum draw for every endpoint before sizing power."} Confirm per-port standards and total available power even if all cables fit. <Link href="/guides/poe-switch-power-budget-calculator-guide">Size a PoE budget</Link></p>}
    </div>
    {valid&&free>0&&size>0&&size<=5&&poe===0&&<label><input type="checkbox" checked={ok} onChange={e=>setOk(e.target.checked)}/> I need extra copper Ethernet ports up to 2.5G, with no PoE or management requirement.</label>}
    {offer&&<><p>One five-port option, with four client ports after uplink. Verify your mesh vendor’s switch requirements. As an Amazon Associate I earn from qualifying purchases.</p>
      <AffiliateButton site="network" product={{slug:"tp-link-tl-sg105-m2-2-5g-switch",asin:"B08ZHGT2ZP",name:"TP-Link TL-SG105-M2",specs:{}}}
        position="planner-shortfall" resolveCreatorsListing={false} modelLabel="TL-SG105-M2"
        offer={{merchant:"Amazon US",label:"Amazon US",priceNote:"",url:"https://www.amazon.com/dp/B08ZHGT2ZP?tag=madabasenet-20&linkCode=ll2&language=en_US&ref_=as_li_ss_tl"}}/></>}
    {valid&&size>5&&<Link href="/guides/home-ethernet-switch-guide">Compare larger switches</Link>}
    {valid&&<CopyPlan params={Object.fromEntries(fields.map(([k],i)=>[k,n[i]]))} anchor="port-plan"/>}
    <small>Checked Dec 29, 2026 · <a href="https://www.tp-link.com/us/support/faq/1842/">Deco topology</a> · <a href="https://www.tp-link.com/us/business-networking/unmanaged-switch/tl-sg105-m2/">Switch ports</a></small>
  </section>
}
const devices=[
  ["Wi-Fi Matter plug","Wi-Fi","No Thread border router needed for this plug. Tapo history and Matter attributes are separate checks.","/guides/tapo-p125m-vs-p110m","Compare US plugs"],
  ["IKEA MYGGBETT","Thread","Needs a working Thread network and border router. Confirm the contact state reaches the target controller before retiring a sensor.","/guides/ikea-parasoll-vs-myggbett-zigbee-matter-thread","Compare the door sensors"],
  ["Aqara Zigbee child","Zigbee","Check the exact accessory against the hub and region. A Matter bridge exposes supported functions only. Keep the existing hub if the required rule already works.","/guides/aqara-hub-m3-home-assistant-matter-guide","Check the M3 bridge"],
  ["Floodlight camera","Vendor app","Verify recording, playback and retention in the maker’s plan. Treat subscriptions, local storage and third-party video support as unconfirmed until documented.","/guides/floodlight-security-cameras-vs-alternatives","Compare recording paths"]
];
const platforms=["Home Assistant","Another Matter home","Manufacturer app only"];
export function PlatformBench(){
  const [d,device]=useState(0),[p,platform]=useState(0);
  useEffect(()=>{
    const q=new URLSearchParams(location.search),item=devices.findIndex(r=>r[0]===q.get("device")),host=platforms.indexOf(q.get("platform")??"");
    if(item>=0&&host>=0){device(item);platform(host)}
  },[]);
  const [,radio,text,link,label]=devices[d];
  const path=d===3?"Camera account":d===2?p===2?"Compatible hub":"Supported bridge":d===1?"Thread border router":"Home router";
  const control=d===3?"Maker playback":p===2?d===1?"Check pairing support":"Maker app":p===0?"HA Matter integration":"Matter controller";
  return <section id="platform-plan" className="bench" aria-label="Platform and gateway checker">
    <h2>What has to talk to what?</h2>
    <div className="bench-fields">
      <label>Device<select value={d} onChange={e=>device(+e.target.value)}>{devices.map(([name],i)=><option key={name} value={i}>{name}</option>)}</select></label>
      <label>Where do you want control?<select value={p} onChange={e=>platform(+e.target.value)}>{platforms.map((name,i)=><option key={name} value={i}>{name}</option>)}</select></label>
    </div>
    <div aria-live="polite"><div className="path-map"><span>{radio}</span><b aria-hidden>→</b><span>{path}</span><b aria-hidden>→</b><span>{control}</span></div>
      <p>{text}</p>
      {p===0&&d!==3&&<p>{d===2?"For a direct Zigbee route, check coordinator and device support separately. Do not pair it to two coordinators.":"For Matter, verify the integration and local IPv6 connectivity."} Check the actual entities in Home Assistant before rebuilding your automation.</p>}
      {d===1&&p===2&&<p>Confirm the maker’s app and hub can commission this sensor. A phone app by itself cannot replace the Thread network.</p>}
      {p===1&&d!==3&&<p>Check the controller’s device type list and which attributes it displays. A border router alone cannot run the automation.</p>}
      <a href={link}>{label} →</a></div>
    <CopyPlan params={{device:devices[d][0],platform:platforms[p]}} anchor="platform-plan"/>
    <small>Path examples · Dec 29, 2026 · <a href="https://www.home-assistant.io/integrations/matter">Home Assistant</a> · <a href="https://www.ikea.com/us/en/p/myggbett-door-window-sensor-smart-60617641/">IKEA</a> · <a href="https://eu.aqara.com/products/aqara-smart-hub-m3">Aqara M3 roles</a></small>
  </section>
}
