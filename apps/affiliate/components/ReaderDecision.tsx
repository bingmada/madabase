import { readerDecision, taskComparison } from "@/lib/topic-guides";

export function ReaderDecision({ site, path }: {site: string; path: string}) {
  const note = readerDecision(site, path);
  if (!note) return null;
  const cases = path.startsWith("/best/") && taskComparison(site, path);
  return <section data-reader-decision={path} className="my-6 max-w-prose">
    <h2 className="text-xl font-bold leading-snug">{note.heading}</h2>
    <p className="mt-2 leading-7">{note.body}</p>
    {note.example && <>
      <h3 className="mt-5 text-lg font-bold">{note.example.title}</h3>
      {note.example.paragraphs.map(text => <p key={text} className="mt-3 leading-7">{text}</p>)}
    </>}
    {cases && <div className="mt-5">
      <h3 className="text-lg font-bold">{cases.title}</h3>
      <dl className="mt-2 grid gap-4 sm:grid-cols-2">
        {cases.rows.map(row => <div className="border-t pt-3" key={row.label}>
          <dt className="font-semibold">{row.label}</dt>
          <dd className="mt-1 leading-6"><p>{row.values.join(" ")}</p></dd>
        </div>)}
      </dl>
    </div>}
  </section>;
}
