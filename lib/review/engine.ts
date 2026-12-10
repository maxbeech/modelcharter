import "server-only";
import { AiError, callJson } from "@/lib/ai/llm";
import { captureServerError } from "@/lib/observability";
import { REVIEW_SCHEMA, REVIEW_SYSTEM } from "./schema";
import { normalizeReview } from "./normalize";
import { verifyReview } from "./verify";
import { pageMarked, pagesFromText, readPdf } from "./pdf";
import { ReviewError, type ReviewResult } from "./types";

export interface ReviewInput {
  /** PDF bytes. Give exactly one of bytes or text. */
  bytes?: Uint8Array;
  text?: string;
}

/**
 * The one entry point every surface calls (the public checker and the vendor
 * file upload). It reads the document, asks the model once, validates the
 * answer, and checks every quote against the text. It returns a real review or
 * throws a ReviewError; it never returns placeholder data.
 */
export async function reviewDocument(input: ReviewInput): Promise<ReviewResult & { pages: string[] }> {
  const pages = input.bytes ? await readPdf(input.bytes) : pagesFromText(input.text ?? "");
  const marked = pageMarked(pages);

  let data: unknown;
  let model: string;
  try {
    ({ data, model } = await callJson({ name: "agreement_review", schema: REVIEW_SCHEMA, system: REVIEW_SYSTEM, user: marked, maxTokens: 12_000 }));
  } catch (err) {
    if (err instanceof AiError) {
      if (err.code === "not_configured") throw new ReviewError("not_configured", "Document review is not switched on here yet.");
      captureServerError(err, { scope: "review", stage: "model", code: err.code, detail: err.detail });
      if (err.code === "payment_required" || err.code === "timeout") {
        throw new ReviewError("reader_busy", "The reader is unavailable right now. Try again in a few minutes.");
      }
      throw new ReviewError("reader_failed", "The review did not complete. Try again, and if it keeps failing, paste the text instead.");
    }
    throw err;
  }

  const review = normalizeReview(data);
  const verified = verifyReview(review, pages);
  return { review: verified.review, unverifiedCount: verified.unverifiedCount, model, pageCount: pages.length, pages };
}
