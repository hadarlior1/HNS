import type { Module } from "../content/types";

export interface SearchHit {
  moduleId: string;
  moduleTitle: string;
  stepId: string;
  stepTitle: string;
  snippet: string; // a piece of the text around the first match
  inTitle: boolean;
}

// Hebrew-friendly normalisation: no niqqud, no quote marks (so עוס finds עו"ס), lower case,
// and final letters folded (ם→מ …) so a word typed in the middle of a phrase still matches.
const FINALS: Record<string, string> = { "ך": "כ", "ם": "מ", "ן": "נ", "ף": "פ", "ץ": "צ" };
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[֑-ׇ]/g, "")
    .replace(/["'״׳`]/g, "")
    .replace(/[ךםןףץ]/g, (c) => FINALS[c])
    .replace(/\s+/g, " ");
}

function snippetAround(text: string, word: string): string {
  // Map the match in the normalised text back to the original text, word by word.
  const words = text.split(/\s+/);
  const i = words.findIndex((w) => normalize(w).includes(word));
  if (i === -1) return words.slice(0, 14).join(" ") + (words.length > 14 ? " …" : "");
  const from = Math.max(0, i - 6);
  const to = Math.min(words.length, i + 9);
  return (from > 0 ? "… " : "") + words.slice(from, to).join(" ") + (to < words.length ? " …" : "");
}

/** Every step whose title, script, tip or warning (or its chapter title) contains all the typed words. */
export function searchCourse(modules: Module[], query: string, limit = 12): SearchHit[] {
  const words = normalize(query).trim().split(" ").filter((w) => w.length > 1);
  if (!words.length) return [];
  const hits: (SearchHit & { score: number })[] = [];
  for (const m of modules) {
    for (const s of m.steps) {
      const body = [s.script, s.tip ?? "", s.warning ?? ""].join(" ");
      const title = normalize(s.title);
      const all = normalize(`${m.title} ${s.title} ${body}`);
      if (!words.every((w) => all.includes(w))) continue;
      const inTitle = words.some((w) => title.includes(w));
      const score = words.filter((w) => title.includes(w)).length * 3 + words.filter((w) => normalize(m.title).includes(w)).length;
      const first = words.find((w) => normalize(body).includes(w)) ?? words[0];
      hits.push({ moduleId: m.id, moduleTitle: m.title, stepId: s.id, stepTitle: s.title, snippet: snippetAround(body, first), inTitle, score });
    }
  }
  return hits
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ score: _score, ...h }) => h);
}

/** Split text into plain and matching parts, for <mark> highlighting. */
export function markParts(text: string, query: string): { text: string; hit: boolean }[] {
  const words = normalize(query).trim().split(" ").filter((w) => w.length > 1);
  return text.split(/(\s+)/).map((part) => ({ text: part, hit: !!part.trim() && words.some((w) => normalize(part).includes(w)) }));
}
