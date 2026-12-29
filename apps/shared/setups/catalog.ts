// Server components only. The client gets the active rows for the current view.
import active from "./active.json";
import { matchSetup, type Setup, type Topic } from "./model";

// Round-robin keeps all five publications visible above the fold on the main site.
const published: Setup[] = active.cases;
const bySite = [...new Set(published.map(x => x.site))].map(site => published.filter(x => x.site === site));
export const setups = Array.from({ length: Math.max(0, ...bySite.map(rows => rows.length)) },
  (_, i) => bySite.flatMap(rows => rows.slice(i, i + 1))).flat();
export const topics: Topic[] = active.directory;
export const setupNav = setups.length ? [["Setup finder", "/setups"]] : [];
export function findSetups(query: string, site?: string, category?: string) {
  return setups.filter(row => (!site || row.site === site) && (!category || row.category === category) && matchSetup(row, query));
}

export function extraModels(site?: string, category?: string) {
  const choices = findSetups("", site, category);
  return [0, 1].flatMap(i => choices.map(({ site, id, title, category, check, skip, options }) => {
    const { name, url, detail, condition, maker, asin } = options[i];
    return { site, id, title, category, check, skip, name, url, detail, condition, maker, asin };
  }));
}
