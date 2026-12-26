import type { SiteKey } from "@/lib/types";
import examples from "../config/practical-checks.json";

const checks = new Map(Object.entries(examples));

export function PracticalCheck({ site, path }: {site: SiteKey; path: string}) {
  const item = checks.get(site + ":" + path);
  if (!item) return null;
  const [question, check, href, label] = item;
  return (
    <section data-practical={path} className="my-6 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-5 sm:p-7">
      <h2 className="text-xl font-bold tracking-tight">{question}</h2>
      <p className="mt-3 max-w-prose leading-7">{check}</p>
      <a className="mt-2 inline-block py-2.5 text-sm font-bold text-[var(--accent)] underline underline-offset-4" href={href}>
        {label} <span aria-hidden="true">→</span>
      </a>
    </section>
  );
}
