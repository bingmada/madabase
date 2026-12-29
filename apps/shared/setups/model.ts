import { rooms } from "../studio-rooms";

export type Topic = { site: string; category: string; guide: string; title: string };
export type Choice = { name: string; maker: string; condition: string; url: string; asin: string; verified: string; detail: string };
export type Ref = { id: string; site: string; title: string };
export type Setup = Topic & Ref & {
  check: string; skip: string; options: Choice[]; guideTitle: string; source?: string; next?: Ref;
  safety?: string; route?: string[]; question?: string;
};
export type Overview = Topic & Ref & { options: Pick<Choice, "name" | "url" | "asin">[] };
export function publication(site: string) {
  return rooms.find(room => room.id === site)!;
}
export function hrefFor(ref: Ref, here?: string) {
  return (ref.site === here ? "/" : publication(ref.site).url) + "setups#" + ref.id;
}
export function topicName(category: string) {
  return category === "wifi" ? "Wi-Fi" : category.replace(/-/g, " ").replace(/^./, c => c.toUpperCase());
}
const normalize = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");
export function matches(row: Topic, query: string, fields: string[] = []) {
  if (!query.trim()) return true;
  const terms = query.split(/\s+/).map(normalize).filter(Boolean);
  const haystack = [row.title, row.category, publication(row.site).title, ...fields].map(normalize);
  return !!terms.length && terms.every(term => haystack.some(field => field.includes(term)));
}
export function matchSetup(row: Setup, q: string) {
  return matches(row, q, [row.guideTitle, row.check, row.skip, ...row.options.flatMap(o => [o.maker, o.name, o.condition, o.detail])]);
}

export type ExtraModel = Ref & Pick<Setup,"check"|"skip"|"category"> & Pick<Choice, "url" | "name" | "condition" | "detail" | "maker" | "asin">;
export function matchModel(x: ExtraModel, query: string) {
  return matches({ ...x, guide: "" }, query, [x.name, x.asin, x.condition, x.maker]);
}
