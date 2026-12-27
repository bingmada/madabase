import { buyerFacingBody, buyerFacingHeading } from "@/lib/conversion-copy";
import { ReaderDecision } from "./ReaderDecision";
import type { Guide } from "@/lib/types";

export const taskNames = {
  buying: "Choosing a model",
  comparison: "Compare options",
  fit: "Check fit",
  ownership: "Costs & care",
  workflow: "Set up & use",
  safety: "Safety limits",
};

export function TopicJump({ items }: { items: Guide[] }) {
  if (!items.length) return null;
  return (
    <nav className="mt-5 flex flex-wrap gap-2" aria-label="More decisions on this page">
      {items.map(item => (
        <a className="rounded-full border border-[var(--border)] bg-white px-4 py-2.5 text-sm font-bold text-[var(--accent)] hover:underline"
           key={item.slug} href={"#check-" + item.familyRole}>
          {taskNames[item.familyRole!]} ↓
        </a>
      ))}
    </nav>
  );
}

export function TopicChecks({ guide, items }: { guide: Guide; items: Guide[] }) {
  if (!items.length) return null;
  const seen = new Set(guide.sections.map(s => s.body.trim()));
  const rows = new Set(guide.comparisonTable?.rows.map(row => JSON.stringify(row)));
  function fresh(set: Set<string>, value: string) {
    if (set.has(value)) return false;
    set.add(value);
    return true;
  }
  return (
    <div className="mt-8 space-y-5">
      {items.map(item => {
        const steps = item.sections.filter(s => fresh(seen, s.body.trim()));
        const table = item.comparisonTable;
        const checks = table?.rows.filter(row => fresh(rows, JSON.stringify(row))) ?? [];
        const id = "check-" + item.familyRole;
        return (
          <section className="scroll-mt-24 rounded-2xl border border-[var(--border)] bg-white p-5 sm:p-7" id={id} aria-labelledby={id + "-heading"} key={item.slug}>
            <p className="eyebrow">{taskNames[item.familyRole!]}</p>
            <h2 id={id + "-heading"} className="mt-2 text-xl font-black leading-snug sm:text-2xl">{item.searchQuestion || item.title}</h2>
            <p className="mt-3 leading-7">{item.quickAnswer || item.dek}</p>
            <ReaderDecision site={item.site} path={"/guides/" + item.slug} />
            {checks.length && table ? (
              <dl className="mt-5 divide-y divide-[var(--border)]">
                {checks.map((row, i) => (
                  <div key={i} className="grid gap-2 py-3 text-sm leading-6 sm:grid-cols-[minmax(8rem,1fr)_3fr]">
                    <dt className="font-bold">{row.label}</dt>
                    <dd className="min-w-0 space-y-1">
                      {row.values.map((v, j) => <p key={j}><strong>{table.columns[j]}</strong> · {v}</p>)}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {steps.length > 0 && (
              <details className="mt-3 rounded-xl bg-[var(--surface-muted)] px-4">
                <summary className="cursor-pointer py-4 text-sm font-bold">{taskNames[item.familyRole!]} · Detailed guidance</summary>
                {steps.map((s, i) => <div className="pb-5" key={i}><h3 className="font-bold">{buyerFacingHeading(s.heading)}</h3><p className="mt-2 leading-7">{buyerFacingBody(s.body)}</p></div>)}
              </details>
            )}
          </section>
        );
      })}
    </div>
  );
}
