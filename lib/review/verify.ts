// Check every quote the model returned against the document it read. A model
// can paraphrase or invent wording even when told not to, and a made-up quote
// presented as the contract's own words is the failure that would make this
// product untrustworthy. So the server checks, and the screen says which
// quotes it could not find instead of hiding them.
//
// Matching ignores case, whitespace, curly versus straight quotes and dash
// styles, because PDF text extraction mangles exactly those. Nothing else is
// forgiven. When the quote is found on a different page than the model said,
// the page is corrected to where it actually is.

import type { Review } from "./types";

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[‘’‚′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[‐-―−]/g, "-")
    .replace(/­/g, "")
    .replace(/-\s+/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

/** Find which page (1-based) holds the quote, or null when it is not in the document. */
export function locateQuote(quote: string, pages: string[]): number | null {
  const q = normalize(quote).replace(/^["'.,;: ]+|["'.,;: ]+$/g, "");
  if (q.length < 8) return null;
  const normPages = pages.map(normalize);
  for (let i = 0; i < normPages.length; i++) if (normPages[i].includes(q)) return i + 1;
  // A quote can run across a page break.
  const joined = normPages.join(" ");
  const at = joined.indexOf(q);
  if (at === -1) return null;
  let offset = 0;
  for (let i = 0; i < normPages.length; i++) {
    offset += normPages[i].length + 1;
    if (at < offset) return i + 1;
  }
  return normPages.length;
}

interface Quoted { quote: string | null; page: number | null; verified?: boolean }

function check<T extends Quoted>(item: T, pages: string[]): T {
  if (!item.quote) return { ...item, verified: undefined };
  const page = locateQuote(item.quote, pages);
  return page === null ? { ...item, verified: false } : { ...item, page, verified: true };
}

/** Mark every quoted finding verified or not, and count the ones that failed. */
export function verifyReview(review: Review, pages: string[]): { review: Review; unverifiedCount: number } {
  const terms = Object.fromEntries(
    Object.entries(review.terms).map(([k, v]) => [k, check(v as Quoted, pages)]),
  ) as unknown as Review["terms"];
  const checks = review.checks.map((c) => check(c, pages));
  const flags = review.flags.map((f) => check(f, pages));
  const all: Quoted[] = [...Object.values(terms), ...checks, ...flags];
  const unverifiedCount = all.filter((x) => x.verified === false).length;
  return { review: { ...review, terms, checks, flags }, unverifiedCount };
}
