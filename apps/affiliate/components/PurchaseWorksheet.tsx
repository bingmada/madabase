"use client";
import { useState } from "react";
import { bottleLoadPlan, equipmentCost } from "@/lib/purchase-worksheets";

const inputClass = "mt-2 block w-full min-w-0 rounded-md border border-[var(--border)] bg-white p-3";
export function BottleLoadWorksheet() {
  const [count, setCount] = useState("4"), [pumps, setPumps] = useState(false), [route, setRoute] = useState("unknown");
  return <section className="mt-6 min-w-0 rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-5" aria-labelledby="bottle-batch-title">
    <h2 id="bottle-batch-title" className="text-xl font-bold">Would a larger D8 load change your routine?</h2>
    <p className="mt-2 text-sm leading-6">Use the batch between washes, not the number of bottles owned. This planning check cannot certify rack fit or cleaning.</p>
    <div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold">Bottles in the usual batch<input className={inputClass} type="number" min="1" max="40" value={count} onChange={e => setCount(e.target.value)} /></label><label className="text-sm font-semibold">Permitted D8 drain route confirmed?<select className={inputClass} value={route} onChange={e => setRoute(e.target.value)}><option value="unknown">Not checked</option><option value="yes">Yes, matches the maker’s setup</option><option value="no">No suitable route</option></select></label></div>
    <label className="mt-4 flex items-start gap-3 text-sm"><input type="checkbox" checked={pumps} onChange={e => setPumps(e.target.checked)} />Pump parts also need to fit in this batch</label>
    <p className="mt-4 font-semibold leading-7" role="status">{bottleLoadPlan(count,pumps,route)}</p>
    <p className="mt-3 text-xs leading-5">Calculated on this device; answers are not sent to Madabase. Count nipples, rings, valves and other detached parts separately against one permitted diagram. Full-cycle timing is not established here.</p>
  </section>;
}

export function EquipmentCostWorksheet() {
  const [upfront,setUpfront]=useState(""), [current,setCurrent]=useState(""), [proposed,setProposed]=useState(""), [months,setMonths]=useState("24");
  const result=equipmentCost(upfront,current,proposed,months);
  const money=(value:number)=>value.toLocaleString("en-US",{style:"currency",currency:"USD"});
  return <section className="mt-6 min-w-0 rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-5" aria-labelledby="equipment-cost-title">
    <h2 id="equipment-cost-title" className="text-xl font-bold">Does buying equipment pay back?</h2>
    <p className="mt-2 text-sm leading-6">Bridge mode alone does not establish a bill saving. Compare written all-in monthly quotes, including equipment, data options, voice requirements, discounts and taxes. Use the same service level.</p>
    <div className="mt-4 grid gap-4 sm:grid-cols-2">{[{label:"Upfront equipment and setup cost ($)",value:upfront,set:setUpfront},{label:"Current all-in monthly bill ($)",value:current,set:setCurrent},{label:"Proposed all-in monthly bill ($)",value:proposed,set:setProposed},{label:"Comparison period (1–120 months)",value:months,set:setMonths}].map(field=><label key={field.label} className="text-sm font-semibold">{field.label}<input className={inputClass} inputMode="decimal" value={field.value} onChange={e=>field.set(e.target.value)} /></label>)}</div>
    <div className="mt-4 leading-7" role="status">{result ? <><p>Monthly difference: <strong>{money(result.saving)}</strong>. Net saving after {months} months: <strong>{money(result.net)}</strong>.</p><p>{result.breakEven === null ? "No payback from monthly savings at these amounts." : `Simple payback: ${result.breakEven} months with unchanged bills.`}</p></> : <p>Enter all four amounts. Blank or invalid costs stay unknown; they are not treated as zero.</p>}</div>
    <p className="mt-3 text-xs leading-5">Net saving = (current − proposed monthly bill) × months − upfront cost. Assumes fixed bills; excludes financing, resale and future repairs. Answers stay on this device. Confirm plan eligibility and the setup checklist before ordering or changing service.</p>
  </section>;
}
