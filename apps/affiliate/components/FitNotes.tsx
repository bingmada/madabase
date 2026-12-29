import checks from "@/config/fit-questions.json";
import evidence from "@/config/fit-sources.json";
import entries from "@/config/fit-entries.json";
import { ResearchLink } from "./ResearchLink";
const questions=new Map(Object.entries(checks));
const references=new Map(Object.entries(evidence));
const intros=new Map(Object.entries(entries));
export function FitNotes({slug}:{slug:string}){
  const check=questions.get(slug), source=references.get(slug), note=intros.get(slug);
  if(!check&&!source&&!note)return null;
  return <aside className="field-fit" data-fit-note={slug}>
    {note&&<><h2>{note.title}</h2><p>{note.body}</p></>}
    {source&&<><h2>{source.title}</h2><p>{source.body}</p><ResearchLink href={source.url} target="_blank" rel="noopener noreferrer">{source.label} ↗</ResearchLink></>}
    {check&&<><strong>{check.check}</strong>
      {!!check.to.length&&<details><summary>Other decisions for this setup</summary>
      <ul>{check.to.map(k=><li key={k}><a href={"/guides/"+k}>{questions.get(k)?.check}</a></li>)}</ul></details>}</>}
  </aside>
}

// The full model record remains at the buying guide anchor. If this page's
// underlying record changes, prefer displaying it to an outdated cross-reference.
export function modelNote(slug:string,index:number,body:string){
 const question=questions.get(slug);
 if(!question||!("shared" in question)||question.shared.anchor!=="guide-section-"+(index+1)||!body.startsWith(question.shared.prefix))return null;
 const {evidence,note}=question.shared;
 return <aside data-model-reference={evidence} className="field-fit"><strong>{note}</strong>{" "}<a href={"/guides/"+evidence}>Full model record and limits →</a></aside>;
}
