"use client";
import { useState } from "react";

export function BuyingNote({
  model,
  asin,
  advice,
  page,
}: {
  model: string;
  asin: string;
  advice: string;
  page: string;
}) {
  const [status, setStatus] = useState("");
  const [extra, setExtra] = useState("");
  const note = [model, "Amazon US · ASIN " + asin, advice, extra.trim(), page]
    .filter(Boolean)
    .join("\n\n");
  return (
    <details className="mb-save" onToggle={() => setStatus("")}>
      <summary>Keep a shopping note for this model</summary>
      <p>
        Match the variant and package, then check the seller, delivery and
        returns. Your notes stay here until you copy them or leave.
      </p>
      <label>
        What you need to verify
        <input
          type="text"
          maxLength={350}
          placeholder="Size, included parts, total with shipping…"
          value={extra}
          onChange={(e) => {
            setExtra(e.target.value);
            setStatus("");
          }}
        />
      </label>
      <textarea
        readOnly
        aria-label="Shopping note to copy"
        onFocus={(e) => e.currentTarget.select()}
        value={note}
        rows={6}
      />
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(note);
            setStatus("Copied");
          } catch {
            setStatus("Select the text above and copy it manually.");
          }
        }}
      >
        Copy note
      </button>
      <span role="status">{status}</span>
    </details>
  );
}
