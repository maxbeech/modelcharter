import "server-only";
import { extractText, getDocumentProxy } from "unpdf";
import { ReviewError } from "./types";

// Per-page text from a PDF with unpdf (a serverless build of pdf.js). Pages are
// kept apart because every finding cites the page it came from, and the quote
// check in ./verify.ts matches against the same page texts.

export const MAX_FILE_BYTES = 15 * 1024 * 1024;
export const MAX_PAGES = 80;
// Roughly 60k tokens: long enough for an MSA with its DPA and order form, short
// enough that one review stays cheap and inside the model's context.
export const MAX_TOTAL_CHARS = 240_000;
// Below this many characters per page there is no real text layer: a scan.
const MIN_CHARS_PER_PAGE = 80;

export async function readPdf(bytes: Uint8Array): Promise<string[]> {
  if (bytes.byteLength === 0) throw new ReviewError("empty", "That file is empty.");
  if (bytes.byteLength > MAX_FILE_BYTES) throw new ReviewError("too_large", "That file is over 15 MB. Upload the agreement itself rather than a bundle.");
  const head = new TextDecoder().decode(bytes.slice(0, 5));
  if (head !== "%PDF-") throw new ReviewError("bad_type", "That file is not a PDF. Upload a PDF or paste the text instead.");

  let pdf;
  try {
    // pdf.js detaches the buffer it is given, so hand it a copy.
    pdf = await getDocumentProxy(bytes.slice());
  } catch {
    throw new ReviewError("unreadable", "That PDF could not be opened. It may be damaged or password protected.");
  }
  const { totalPages, text } = await extractText(pdf, { mergePages: false });
  if (totalPages > MAX_PAGES) throw new ReviewError("too_large", `That PDF has ${totalPages} pages. The limit is ${MAX_PAGES}; upload the agreement without its exhibits.`);
  const pages = (Array.isArray(text) ? text : [text]).map((t) => (t ?? "").replace(/\s+\n/g, "\n").trim());
  const chars = pages.reduce((n, p) => n + p.length, 0);
  if (chars / Math.max(1, pages.length) < MIN_CHARS_PER_PAGE) {
    throw new ReviewError("scanned", "This PDF is a scan with no text layer, so it cannot be read reliably. Paste the text, or upload a PDF exported from the original document.");
  }
  return pages;
}

/** Pasted text is one page; its citations say page 1, which is honest. */
export function pagesFromText(text: string): string[] {
  const t = text.replace(/\r\n/g, "\n").trim();
  if (t.length < 200) throw new ReviewError("empty", "Paste the full agreement. That is too short to review.");
  return [t];
}

export function pageMarked(pages: string[]): string {
  const total = pages.reduce((n, p) => n + p.length, 0);
  if (total > MAX_TOTAL_CHARS) throw new ReviewError("too_large", "That document is too long to review in one go. Upload the agreement without its exhibits.");
  return pages.map((p, i) => `[PAGE ${i + 1}]\n${p || "(no text on this page)"}`).join("\n\n");
}
