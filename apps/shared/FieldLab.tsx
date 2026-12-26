"use client";

import { useState } from "react";
import { rooms, type Room } from "./studio-rooms";
import { calculate, problems } from "./field-math";

function Bench({ room, local, currentPath }: { room: Room; local: boolean; currentPath?: string }) {
  const spec = problems[room];
  const example = spec.fields.map((f) => String(f[1]));
  const [values, setValues] = useState(example);
  const result = calculate(room, values);
  const max = Math.max(1, ...(result?.rows.map((r) => Math.abs(r[1])) ?? []));
  const changed = example.some((v, i) => v !== values[i]);
  const base = local ? "/" : rooms.find((r) => r.id === room)!.url;
  return (
    <div className="mb-work">
      <div>
        <h2>{spec.title}</h2>
        <p>{spec.hint}</p>
        <div className="mb-fields">
          {spec.fields.map(([label, , min, max, decimals], i) => (
            <label key={label}>
              {label}
              <input
                type="number"
                min={min}
                max={max}
                step={decimals === 2 ? 0.01 : decimals ? 0.1 : 1}
                inputMode={decimals ? "decimal" : "numeric"}
                value={values[i]}
                onChange={(e) =>
                  setValues(
                    values.map((v, k) => (i === k ? e.target.value : v)),
                  )
                }
              />
            </label>
          ))}
        </div>
        <div className="mb-reset">
          <span>
            {changed
              ? "Your inputs · on this page only"
              : "Example values · edit to try yours"}
          </span>
          <button type="button" onClick={() => setValues(example)}>
            Reset example
          </button>
        </div>
      </div>
      <div className="mb-result">
        <div aria-live="polite" aria-atomic="true">
          {result ? (
            <>
              <span className="mb-tag">{result.label}</span>
              <strong>{result.value}</strong>
              <div className="mb-gauges">
                {result.rows.map(([name, value]) => (
                  <div key={name}>
                    <span>{name}</span>
                    <i>
                      <b
                        style={{
                          width: (Math.abs(value) / max) * 100 + "%",
                          backgroundColor:
                            value < 0 ? "var(--orange)" : undefined,
                        }}
                      />
                    </i>
                    <span>{value}</span>
                  </div>
                ))}
              </div>
              <p>{result.note}</p>
            </>
          ) : (
            <p>
              Enter a value for each field.{" "}
              {spec.fields
                .map(
                  ([label, , min, max, dp]) =>
                    label +
                    " (" +
                    min +
                    "–" +
                    max +
                    ", " +
                    (dp ? "up to " + dp + " decimal places" : "whole numbers") +
                    ")",
                )
                .join(". ")}
              .
            </p>
          )}
        </div>
        <div className="mb-paths">
          {spec.paths.filter(([, path]) => "/" + path !== currentPath).map(([label, path]) => (
            <a key={path} href={base + path}>
              {label} →
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

export function FieldLab({ site, currentPath }: { site?: string; currentPath?: string }) {
  const [active, setActive] = useState<Room>("network");
  const room = site ? rooms.find((r) => r.id === site)?.id : active;
  if (!room) return null;
  return (
    <section
      id="workbench"
      aria-label="Before you buy calculators"
      className="mb-lab not-prose"
    >
      <div className="mb-switch">
        <span className="mb-tag">Work it out</span>
        {!site ? (
          <div role="group" aria-label="Choose a calculation">
            {rooms.map((r) => (
              <button
                key={r.id}
                type="button"
                aria-pressed={active === r.id}
                onClick={() => setActive(r.id)}
              >
                {r.short}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      {site ? (
        <Bench room={room} local currentPath={currentPath} />
      ) : (
        rooms.map((r) => (
          <div hidden={r.id !== active} key={r.id}>
            <Bench room={r.id} local={false} />
          </div>
        ))
      )}
    </section>
  );
}
