import fitSources from "../config/fit-sources.json";
import fitEntries from "../config/fit-entries.json";
import fitQuestions from "../config/fit-questions.json";
const fitChanges=new Set(["home-ethernet-switch-guide","netgear-gs908e-review","hatch-rest-sound-machine",...Object.keys(fitSources),...Object.keys(fitEntries),...Object.keys(fitQuestions),"breast-milk-storage-bags-buying-guide","2-5g-vs-10g-switch-for-home-nas-guide","rfid-feeder-vs-microchip-feeder-guide","floodlight-security-cameras-buying-guide"]);
import type { Guide } from "./types";
import moves from "../config/guide-moves.json";
import checks from "../config/practical-checks.json";
import intros from "../config/topic-intros.json";

import cases from "../config/reader-decisions.json";

import comparisons from "../config/task-comparisons.json";

const tasks = new Map(Object.entries(comparisons));
export function taskComparison(site: string, path: string) {
  return tasks.get(site + ":" + path);
}

type EditorialNote = { heading: string; body: string; example?: { title: string; paragraphs: string[] } };
const examples = new Map<string, EditorialNote>(Object.entries(cases));
export function readerDecision(site: string, path: string) {
  return examples.get(site + ":" + path);
}

const targets = new Map<string, string>(Object.entries(moves));
const openings = new Map<string, string>(Object.entries(intros));
const destinations = new Set(Array.from(targets, ([key, slug]) => key.split(":")[0] + ":" + slug));
const keyOf = (guide: Guide) => guide.site + ":" + guide.slug;

export function topicDestination(guide: Guide) {
  return targets.get(keyOf(guide));
}

export function includedGuides(guide: Guide, siblings: readonly Guide[]) {
  if (!destinations.has(keyOf(guide))) return [];
  return siblings.filter(s => s.site === guide.site && s.familySlug === guide.familySlug &&
    s.publicationStatus !== "draft" && topicDestination(s) === guide.slug);
}

// A new worked example revises the article, not the catalog or offer verification.
export function articleRevision<T extends { site: string; slug: string; updatedAt?: string }>(kind: "reviews" | "best" | "guides", item: T): T {
  if (fitChanges.has(item.slug) && !(Date.parse(item.updatedAt ?? "") > Date.UTC(2026,11,29,23,59,59))) return {...item,updatedAt:"December 29, 2026"};
  if (readerDecision(item.site, "/" + kind + "/" + item.slug)) {
    if (Date.parse(item.updatedAt ?? "") > Date.UTC(2026, 11, 27, 23, 59, 59)) return item;
    return { ...item, updatedAt: "December 27, 2026" };
  }
  if ((kind === "guides" && openings.has(item.site + ":" + item.slug)) ||
      Object.prototype.hasOwnProperty.call(checks, item.site + ":/" + kind + "/" + item.slug)) {
    if (Date.parse(item.updatedAt ?? "") > Date.UTC(2026, 11, 26, 23, 59, 59)) return item;
    return { ...item, updatedAt: "December 26, 2026" };
  }
  return item;
}

// Match sources by both URL and observation. Keep the original verification dates.
export function editTopic(guide: Guide, siblings: readonly Guide[]): Guide {
  const dek = openings.get(keyOf(guide));
  const combined = includedGuides(guide, siblings);
  const next = { ...articleRevision("guides", guide), dek: dek ?? guide.dek };
  if (!combined.length) return next;
  const all = [guide, ...combined];
  return {
    ...next,
    sources: Array.from(new Map(all.flatMap(s => s.sources ?? []).map(s => [s.url + "\n" + (s.note ?? ""), s])).values()),
    editorialMethod: [...new Set(all.flatMap(s => s.editorialMethod ?? []))],
    communityEvidence: Array.from(new Map(all.flatMap(s => s.communityEvidence ?? []).map(s => [s.url, s])).values()),
  };
}
