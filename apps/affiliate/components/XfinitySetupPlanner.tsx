"use client";
import Link from "next/link";
import {trackShopping} from "../../../shared/shopping-analytics";

import { useRef, useState, type FormEvent } from "react";
import { discoveryEvent } from "../../shared/SearchControls";
import { xfinitySetupPlan, xfinitySource, type XfinityPlan, type XfinityPlanInput } from "@/lib/xfinity-setup";

const initial: XfinityPlanInput = { goal: "", router: "unknown", features: "unknown", apMode: "unknown", service: "unknown" };

export function XfinitySetupPlanner() {
  const [answers, setAnswers] = useState(initial);
  const [result, setResult] = useState<XfinityPlan | null>(null);
  const [copyStatus, setCopyStatus] = useState("");
  const [copyFallback, setCopyFallback] = useState("");
  const resultRef = useRef<HTMLDivElement>(null);
  function change(key: keyof XfinityPlanInput, value: string) {
    setAnswers(key === "goal" ? { ...initial, goal: value } : { ...answers, [key]: value });
    setResult(null); setCopyStatus(""); setCopyFallback("");
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = xfinitySetupPlan(answers);
    setResult(next); setCopyStatus(""); setCopyFallback("");
    const outcome: Record<string,string> = {"keep-gateway":"keep","coverage-first":"coverage","bridge-plan":"bridge","replacement-plan":"replace","access-point":"ap"};
    trackShopping("decision_complete",outcome[next.id]??"verify");
    discoveryEvent("setup_plan_complete", `xfinity:${next.id}`);
    requestAnimationFrame(() => resultRef.current?.focus({ preventScroll: true }));
  }
  async function copy() {
    if (!result) return;
    const text = [result.title, result.summary, ...result.steps, `Reference: ${xfinitySource}`, "Documentation checked December 1, 2026; verify current service and equipment before changing settings."].join("\n\n");
    try { await navigator.clipboard.writeText(text); setCopyStatus("Checklist copied."); trackShopping("decision_save","copy"); }
    catch { setCopyFallback(text); setCopyStatus("Select and copy the checklist below."); }
    discoveryEvent("setup_plan_copy", `xfinity:${result.id}`);
  }
  return <section className="compat-panel" id="xfinity-setup-planner" aria-labelledby="xfinity-plan-title">
    <p className="eyebrow">Choose the topology before the hardware</p>
    <h2 id="xfinity-plan-title">Which Xfinity setup should you check?</h2>
    <p>Choose your goal and the features you need. Changing an answer clears the previous result.</p>
    <form onSubmit={submit}>
      <fieldset className="compat-form">
        <legend className="sr-only">Your Xfinity setup requirements</legend>
        <label><span>What do you want to change?</span><select required value={answers.goal} onChange={e => change("goal", e.target.value)}>
          <option value="" disabled>Select a goal…</option>
          <option value="keep">Nothing — the current setup works</option>
          <option value="coverage">Improve coverage in weak rooms</option>
          <option value="own-router">Use my own router&apos;s routing features</option>
          <option value="replace">Replace the rented gateway with my own modem</option>
        </select></label>
        {answers.goal === "own-router" ? <>
          <label><span>Is a separate router ready to use?</span><select value={answers.router} onChange={e => change("router", e.target.value)}><option value="unknown">Not confirmed</option><option value="yes">Yes — I have identified the router and WAN connection</option><option value="no">No</option></select></label>
          {answers.router === "yes" ? <label><span>Which Xfinity features must you keep?</span><select value={answers.features} onChange={e => change("features", e.target.value)}><option value="unknown">I have not checked</option><option value="activated-extenders">Xfinity WiFi Extenders are already activated</option><option value="keep">I need gateway personalization, CyberSecure or Extender support</option><option value="not-needed">None needed, and no Xfinity Extenders are activated</option></select></label> : null}
          {answers.router === "yes" && answers.features === "keep" ? <label><span>Does your exact router support access-point mode?</span><select value={answers.apMode} onChange={e => change("apMode", e.target.value)}><option value="unknown">Not confirmed</option><option value="yes">Yes — checked in its manufacturer instructions</option><option value="no">No</option></select></label> : null}
        </> : null}
        {answers.goal === "replace" ? <label><span>Have you checked the exact modem and service terms?</span><select value={answers.service} onChange={e => change("service", e.target.value)}><option value="unknown">Not all checks are complete</option><option value="checked">Address, speed tier, voice and current plan terms checked</option></select></label> : null}
        <div className="compat-wide"><button type="submit">Build my setup checklist</button></div>
      </fieldset>
    </form>
    {result ? <div className="compat-result" ref={resultRef} tabIndex={-1} role="region" aria-label="Your Xfinity setup checklist" data-setup-result={result.id}>
      <h3>{result.title}</h3><p>{result.summary}</p><ol>{result.steps.map(step => <li key={step}>{step}</li>)}</ol>
      <button className="decision-button" type="button" onClick={copy}>Copy this checklist</button><p role="status" className="evidence-note">{copyStatus}</p>
      {copyFallback ? <label className="checklist-copy">Your checklist<textarea readOnly value={copyFallback} rows={8} /></label> : null}
      {result.id==="keep-gateway" && <p>Keep the gateway and leave bridge mode off. No additional router is needed for this goal.</p>}
      {result.id==="coverage-first" && <p><Link href="/guides/mesh-wifi-node-placement-guide">Check node placement in the weak room →</Link></p>}
      {["bridge-plan","access-point"].includes(result.id) && <p><Link href="/guides/deco-be63-ethernet-backhaul-setup">Using a Deco? Check the Ethernet wiring for this mode →</Link></p>}
      {result.id==="replacement-plan" && <p><Link href="/guides/mesh-wifi-vs-single-router-guide">After checking modem approval, size the router for your home →</Link></p>}
      <p><a href={xfinitySource}>Read Xfinity&apos;s current bridge-mode instructions →</a></p>
    </div> : null}
    <p className="evidence-note mt-4">Planning guidance; no network settings are changed. Answers stay in this page. Analytics records the result category, not your answers. <a href={xfinitySource}>Xfinity documentation</a> checked December 1, 2026. The comparison below also works without the planner.</p>
  </section>;
}
