/**
 * Check that prose written by the language model only uses numbers we gave it.
 * One invented pace destroys trust in the whole report, so a reply with a
 * number that isn't in the facts is thrown away and our own wording is used.
 */
const WORDS = /\b\d[\d,]*(?:[.:]\d+)*\b/g;

const norm = (s: string) => s.replace(/,/g, '').replace(/\.0+$/, '');

export function numbersIn(text: string): string[] {
  return (text.match(WORDS) ?? []).map(norm);
}

/** Numbers in `text` that appear nowhere in `facts`. Empty means grounded. */
export function ungrounded(text: string, facts: string[]): string[] {
  const known = new Set<string>();
  for (const n of facts.flatMap(numbersIn)) {
    known.add(n);
    // "7.4%" may fairly be written as "about 7%".
    if (/^\d+\.\d+$/.test(n)) {
      known.add(String(Math.round(Number(n))));
      known.add(String(Math.floor(Number(n))));
    }
  }
  return numbersIn(text).filter((n) => !known.has(n));
}
