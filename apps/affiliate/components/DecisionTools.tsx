"use client";
import { AffiliateButton } from "./AffiliateButton";
import Link from "next/link";

import { useEffect, useRef, useState } from "react";
import { trackShopping } from "../../../shared/shopping-analytics";
import {
  apDiagram,
  routerDiagram,
  checkWiring,
  initialWiring,
  ports,
  feeds,
  layouts,
  usesSwitch,
  usesGatewayPorts,
  wiringHash,
  readWiring,
  decoPath,
  pickPlug,
  plugs,
  type Need,
  type Wiring,
} from "@/lib/decision-tools";
import styles from "./DecisionTools.module.css";

function Diagram({ steps }: { steps: string[] }) {
  return (
    <ol className={styles.path}>
      {steps.map((step, i) => (
        <li key={i}>{step}</li>
      ))}
    </ol>
  );
}
function useEntry() {
  useEffect(() => {
    let internal = false;
    try {
      internal = /(^|\.)madabase\.com$/.test(
        new URL(document.referrer).hostname,
      );
    } catch {
      /* No referrer. */
    }
    trackShopping("decision_view", internal ? "internal" : "landing");
  }, []);
}
function Field({
  label,
  value,
  options,
  update,
}: {
  label: string;
  value: string | number;
  options: Record<string, string>;
  update: (v: string) => void;
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => update(e.target.value)}>
        {Object.entries(options).map(([key, name]) => (
          <option value={key} key={key}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
const counts = (max: number, min = 0) =>
  Object.fromEntries(
    Array.from({ length: max - min + 1 }, (_, i) => [i + min, String(i + min)]),
  );
function SavePlan({ plan }: { plan: Wiring }) {
  const [note, notify] = useState(""),
    [fallback, setFallback] = useState("");
  const url = "https://network.madabase.com" + decoPath + wiringHash(plan);
  const result = checkWiring(plan);
  const text = [
    result.title,
    result.detail,
    plan.model + " · " + plan.mode,
    feeds[plan.feed],
    layouts[plan.layout],
    plan.nodes + " satellite(s), " + plan.clients + " other device(s)",
    result.diagram.join(" → "),
    ...result.budget,
    "Add nodes in the app before connecting Ethernet. Use one path per node. Check each negotiated rate.",
    url,
  ].join("\n");
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      notify("Link copied.");
      trackShopping("decision_save", "link");
    } catch {
      setFallback(url);
      notify("Select and copy the link below.");
    }
  }
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([text], { type: "text/plain;charset=utf-8" }),
    );
    a.download = "Deco-" + plan.model + "-wiring.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    notify("Download requested.");
    trackShopping("decision_save", "file");
  }
  return (
    <>
      <div className={styles.actions}>
        <button type="button" onClick={download}>
          Save checklist
        </button>
        <button type="button" onClick={copy}>
          Copy plan link
        </button>
      </div>
      <p role="status">{note}</p>
      {fallback && (
        <textarea
          aria-label="Plan link"
          readOnly
          onFocus={(e) => e.target.select()}
          value={fallback}
        />
      )}
      <small>
        Anyone with the link can see these selections. The link leaves out
        tracking parameters.
      </small>
    </>
  );
}
export function DecoTool() {
  useEntry();
  const [a, set] = useState(initialWiring),
    [shown, show] = useState(false),
    [invalid, warn] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function restore() {
      if (!location.hash.startsWith("#wiring-")) return;
      const saved = readWiring(location.hash);
      warn(!saved);
      set(saved ?? initialWiring);
      show(Boolean(saved));
      requestAnimationFrame(() =>
        document
          .getElementById(saved ? "wiring-result" : "wiring")
          ?.scrollIntoView({ block: "start" }),
      );
    }
    restore();
    window.addEventListener("hashchange", restore);
    return () => window.removeEventListener("hashchange", restore);
  }, []);
  function change(patch: Partial<Wiring>) {
    show(false);
    warn(false);
    set({ ...a, ...patch });
    if (location.hash.startsWith("#wiring-"))
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
  }
  const result = checkWiring(a);
  return (
    <>
      <section
        id="wiring"
        className={styles.panel}
        data-clarity-mask="true"
        aria-labelledby="wiring-label"
      >
        <h2 id="wiring-label">Check my wiring</h2>
        <p>
          Trace one group of wired satellites with the same connection point.
          Use the Deco app to confirm Operation Mode.
        </p>
        {invalid && (
          <p role="alert">
            This saved plan is incomplete or outdated. Start a new check below.
          </p>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            show(true);
            trackShopping("decision_complete", result.status);
            requestAnimationFrame(() => box.current?.focus());
          }}
        >
          <div className={styles.fields}>
            <Field
              label="Deco operation mode"
              value={a.mode}
              options={{
                unknown: "I need to check",
                router: "Wi-Fi Router",
                ap: "Access Point (AP)",
              }}
              update={(mode) => change({ mode: mode as Wiring["mode"] })}
            />
            <Field
              label="What feeds the main Deco?"
              value={a.feed}
              options={feeds}
              update={(feed) => change({ feed: feed as Wiring["feed"] })}
            />
            <Field
              label="Where do the satellites connect?"
              value={a.layout}
              options={layouts}
              update={(layout) =>
                change({ layout: layout as Wiring["layout"] })
              }
            />
            <Field
              label="Deco model (US)"
              value={a.model}
              options={Object.fromEntries(
                Object.keys(ports).map((k) => [k, k]),
              )}
              update={(model) => change({ model: model as Wiring["model"] })}
            />
            <Field
              label="Wired satellites, excluding main"
              value={a.nodes}
              options={counts(6, 1)}
              update={(v) => change({ nodes: +v })}
            />
            <Field
              label="Other devices at that same point"
              value={a.clients}
              options={counts(16)}
              update={(v) => change({ clients: +v })}
            />
            {usesSwitch(a) && (
              <Field
                label="Usable switch ports, including uplink"
                value={a.capacity}
                options={{
                  0: "Unknown",
                  4: "4",
                  5: "5",
                  8: "8",
                  10: "10",
                  12: "12",
                  16: "16",
                  24: "24",
                }}
                update={(v) => change({ capacity: +v })}
              />
            )}
            {usesGatewayPorts(a) && (
              <Field
                label="Router LAN ports for this layout"
                value={a.lan}
                options={{ ...counts(12, 1), 0: "Unknown" }}
                update={(v) => change({ lan: +v })}
              />
            )}
          </div>
          <small>
            {a.model} · {ports[a.model].join(" / ")} GbE per unit.{" "}
            {a.model === "BE85" ? "Count the shared combo port once. " : ""}
            Include every cable shown, even if already connected. Exclude ports
            reserved for other uses.
          </small>
          <div className={styles.actions}>
            <button type="submit">Check wiring &amp; ports</button>
            <button type="button" onClick={() => change(initialWiring)}>
              Reset
            </button>
            <a href="#wiring-examples">See both diagrams ↓</a>
          </div>
        </form>
        {shown && (
          <div
            className={styles.result}
            id="wiring-result"
            role="region"
            aria-label="Wiring result"
            tabIndex={-1}
            ref={box}
            data-decision={result.status}
          >
            <h3>{result.title}</h3>
            <p>{result.detail}</p>
            {result.diagram.length > 0 && (
              <>
                <strong>
                  {result.status === "adjust"
                    ? "Target path after adjustments"
                    : "Cable path"}
                </strong>
                <Diagram steps={result.diagram} />
              </>
            )}
            {result.budget.map((s) => (
              <div key={s}>{s}</div>
            ))}
            {result.short && (
              <Link href="/guides/5-port-vs-8-port-2-5gbe-switch">
                Compare switch sizes after counting cables →
              </Link>
            )}
            {result.budget.length > 0 && (
              <p>
                Port count only. Each link has its own speed limit.{" "}
                {a.model === "BE67"
                  ? "Using the 10G uplink leaves one 2.5G and one 1G port."
                  : ""}{" "}
                <Link href="/compatibility/ethernet">Check the slowest link →</Link>
              </p>
            )}
            <SavePlan plan={a} key={wiringHash(a)} />
          </div>
        )}
        <small>
          This checks a single star layout using your answers. It cannot inspect
          your network or change settings. Analytics records outcome categories
          and save actions.
        </small>
      </section>
      <section id="wiring-examples" className={styles.section}>
        <h2>Two ways to wire Ethernet backhaul</h2>
        <div className={styles.examples}>
          <figure>
            <h3>Router mode</h3>
            <Diagram steps={routerDiagram} />
            <figcaption>
              Every wired satellite sits behind the main Deco. Keep the modem
              side separate.
            </figcaption>
          </figure>
          <figure>
            <h3>Access point mode</h3>
            <Diagram steps={apDiagram} />
            <figcaption>
              Each node can connect to the same router LAN. A satellite can also
              connect through the main Deco.
            </figcaption>
          </figure>
        </div>
        <p>
          <strong>Two Decos on an AT&amp;T BGW320?</strong> With the gateway
          routing and Deco in AP mode, separate LAN cables can work. In router
          mode, move the satellite to the main Deco LAN. Check the passthrough
          target before changing anything.
        </p>
        <p>
          <strong>Still showing Wi-Fi?</strong> Try a known-good cable directly
          from the main Deco to one satellite. If Ethernet appears, reintroduce
          the wall run and switch separately. Check switch support for IEEE
          1905.1 and the model’s loop detection behavior.
        </p>
      </section>
    </>
  );
}

function PackMatch({id,count}:{id:keyof typeof plugs;count:number}) {
  const {asin,slug,pack,single}=plugs[id];
  if(count!==pack)return <p>Our verified US listing contains {pack} plugs. {count<pack?"That leaves "+(pack-count)+" extra.":"One box falls short."} <a href={single} target="_blank" rel="noopener noreferrer">Check the maker’s single-unit version</a>. US single-unit stock is unconfirmed.</p>;
  return <div><p>As an Amazon Associate I earn from qualifying purchases.</p>
    <AffiliateButton site="smarthome" product={{name:id+" US "+pack+"-pack",slug,asin,specs:{}}}
      position="plug-exact-pack" modelLabel={id+" "+pack+"-pack"} resolveCreatorsListing={false}
      offer={{merchant:"Amazon US",url:"https://www.amazon.com/dp/"+asin+"?tag=madabasesmart-20&linkCode=ll2&language=en_US&ref_=as_li_ss_tl",label:"Amazon US",priceNote:""}} /></div>;
}
export function TapoTool() {
  useEntry();
  const [need, setNeed] = useState<Need>("control"),
    [fit, setFit] = useState(false),
    [count, setCount] = useState(1),
    [shown, show] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const result = pickPlug(need, fit, count);
  function details(id: keyof typeof plugs) {
    return (
      <a
        className={styles.modelLink}
        href={"/reviews/" + plugs[id].slug}
        onClick={() =>
          trackShopping(
            "shopping_model_open",
            "tapo-choice",
            "smarthome:" + plugs[id].slug,
          )
        }
      >
        {id} details →
      </a>
    );
  }
  return (
    <>
      <section className={styles.models} aria-label="US Matter plug options">
        {(["P110M", "P125M"] as const).map((id, i) => (
          <article key={id} data-picked={shown && result.id===id}>
            <svg
              width="34"
              height="34"
              viewBox="0 0 32 32"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {i === 0 ? (
                <>
                  <path d="M4 4v24h24M10 22v-6m7 6V8m7 14V12" />
                </>
              ) : (
                <>
                  <rect x="3" y="6" width="26" height="20" rx="6" />
                  <path d="M12 11v5m8-5v5m-6 6a2 2 0 014 0" />
                </>
              )}
            </svg>
            <h2>{id}</h2>
            <strong>{plugs[id].feature}</strong>
            <p>{plugs[id].detail}</p>
            <small>US · {plugs[id].pack}-pack</small>
            {details(id)}
          </article>
        ))}
      </section>
      <p className={styles.note}>
        These are the packs in our US catalog. Check the M suffix, quantity,
        seller and returns on the live listing. We may earn a commission from
        purchases through links on our model pages.
      </p>
      <section
        className={styles.panel}
        id="plug-picker"
        data-clarity-mask="true"
        aria-labelledby="picker-label"
      >
        <h2 id="picker-label">Which plug fits my setup?</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            show(true);
            trackShopping("decision_complete", result.id.toLowerCase());
            requestAnimationFrame(() => box.current?.focus());
          }}
        >
          <div className={styles.fields}>
            <Field
              label="What do you need?"
              value={need}
              options={{
                control: "On/off control and routines",
                energy: "Energy history in the Tapo app",
                platform: "Energy data in another platform",
                keep: "My current plug already works",
              }}
              update={(v) => {
                show(false);
                setNeed(v as Need);
              }}
            />
            {need !== "keep" && need !== "platform" && (
              <>
                <Field
                  label="How many outlets?"
                  value={count}
                  options={counts(12, 1)}
                  update={(v) => {
                    show(false);
                    setCount(+v);
                  }}
                />
                <Field
                  label="Clearance and load limits checked?"
                  value={fit ? "yes" : "no"}
                  options={{
                    no: "I still need to check",
                    yes: "Yes, both fit my use",
                  }}
                  update={(v) => {
                    show(false);
                    setFit(v === "yes");
                  }}
                />
              </>
            )}
          </div>
          <div className={styles.actions}>
            <button type="submit">Check my choice</button>
          </div>
        </form>
        {shown && (
          <div
            ref={box}
            className={styles.result}
            tabIndex={-1}
            role="region"
            aria-label="Plug result"
            data-decision={result.id}
          >
            <h3>{result.title}</h3>
            <p>{result.detail}</p>
            {(result.id === "P110M" || result.id === "P125M") &&
              <PackMatch id={result.id} count={count} /> }
            {(result.id === "P110M" || result.id === "P125M") && details(result.id)}
            {need === "platform" && (
              <Link href="/guides/tapo-p110m-matter-vs-tapo-integration">
                Compare Matter and Tapo in Home Assistant →
              </Link>
            )}
          </div>
        )}
      </section>
    </>
  );
}
