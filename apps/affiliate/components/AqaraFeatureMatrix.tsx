"use client";

import { useState } from "react";
import { discoveryEvent } from "../../shared/SearchControls";
import { aqaraFeatureCheckedAt, aqaraFeatureChecks, aqaraM3Bridge, homeAssistantMatter } from "@/lib/aqara-feature-checks";

export function AqaraFeatureMatrix() {
  const [selected, setSelected] = useState("all");
  const rows = aqaraFeatureChecks.filter(row => selected === "all" || row.id === selected);
  return <section className="mt-8 min-w-0 rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-4 sm:p-5" id="aqara-feature-check" aria-labelledby="aqara-feature-title">
    <p className="eyebrow">Device and feature check</p>
    <h2 className="mt-2 text-2xl font-bold" id="aqara-feature-title">Check the exact sensor and integration path</h2>
    <p className="mt-3 leading-7">Start with the model on your device, then check its connection path and actual Home Assistant entities before moving automations or buying a hub. FP300 has a Thread-or-Zigbee choice; its instructions do not apply to FP2.</p>
    <label className="mt-5 block text-sm font-semibold" htmlFor="aqara-device-filter">Which device are you checking?</label>
    <select className="mt-2 w-full min-w-0 max-w-full rounded-md border border-[var(--border)] bg-white p-3 text-sm" id="aqara-device-filter" value={selected} onChange={event => {
      setSelected(event.target.value);
      discoveryEvent("setup_feature_select", `aqara:${event.target.value}`);
    }}><option value="all">Compare all {aqaraFeatureChecks.length} devices</option>{aqaraFeatureChecks.map(row => <option value={row.id} key={row.id}>{row.name}</option>)}</select>
    <p className="mt-3 text-sm text-[var(--muted)]" role="status">Showing {rows.length} device {rows.length === 1 ? "path" : "paths"}.</p>
    <div className="mt-4 grid gap-4">{rows.map(row => <article className="min-w-0 rounded-md border border-[var(--border)] bg-white p-4 sm:p-5" key={row.id} data-aqara-device={row.id}>
      <h3 className="text-lg font-bold">{row.name}</h3>
      <p className="mt-1 text-sm font-semibold text-[var(--brand)]">{row.identity}</p>
      {"changeWarning" in row ? <p className="mt-3 rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-sm font-semibold leading-6">{row.changeWarning}</p> : null}
      <dl className="mt-4 grid gap-3 text-sm leading-6 sm:grid-cols-[9rem_minmax(0,1fr)]">
        <dt className="font-bold">Connection path</dt><dd>{row.path}</dd>
        <dt className="font-bold">Documented</dt><dd>{row.documented}</dd>
        <dt className="font-bold">Check in your setup</dt><dd>{row.verify}</dd>
        <dt className="font-bold">Not established</dt><dd>{row.notAssumed}</dd>
      </dl>
      <p className="mt-4 text-sm leading-6">Model references: {row.sources.map((source, index) => <span key={source.href}>{index ? " · " : ""}<a className="font-semibold underline underline-offset-4" href={source.href}>{source.label}</a></span>)}</p>
      <p className="mt-2 text-xs leading-5 text-[var(--muted)]">Documentation checked {"checkedAt" in row ? row.checkedAt : aqaraFeatureCheckedAt}.</p>
      {"modelHref" in row ? <a className="mt-3 inline-block text-sm font-semibold underline" href={row.modelHref}>FP300 model, battery and buying checks →</a> : null}
    </article>)}</div>
    <div className="mt-5 rounded-md border border-[var(--border)] bg-white p-4 text-sm leading-6">
      <h3 className="font-bold">Record versions before changing a working integration</h3>
      <p className="mt-2">Record Home Assistant Core, Matter Server and device firmware, plus M3 firmware when using its bridge. Compare the entities before and after a change. A missing feature stays unresolved until your actual setup or exact version documentation confirms it.</p>
      <p className="mt-2">Source-check dates appear with each device. No hands-on pairing or tested version combination is claimed here; the cited sources do not establish one minimum M3/Home Assistant version for every row.</p>
      <p className="mt-2"><a className="font-semibold underline" href={homeAssistantMatter}>Home Assistant Matter and bridge guidance</a> · <a className="font-semibold underline" href={aqaraM3Bridge}>Aqara M3 bridge documentation</a></p>
    </div>
  </section>;
}
