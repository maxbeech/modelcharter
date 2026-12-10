// The shape of a reviewed agreement. Shared by the server (engine, storage) and
// the browser (the result screen), so it holds types and pure helpers only.

import type { DocKind } from "./checklists";

export type NoticeUnit = "days" | "business_days" | "months";

/** One extracted term. `quote` is copied from the document; `page` is where it is. */
export interface Cited<T> {
  value: T | null;
  quote: string | null;
  page: number | null;
  /** Set by the server: true when the quote was found in the document text. */
  verified?: boolean;
}

export interface ReviewTerms {
  effective_date: Cited<string>;
  initial_term_months: Cited<number>;
  end_date: Cited<string>;
  auto_renews: Cited<boolean>;
  renewal_term_months: Cited<number>;
  notice: Cited<{ amount: number; unit: NoticeUnit }>;
  fees: Cited<string>;
  price_increase: Cited<string>;
  governing_law: Cited<string>;
}

export type CheckStatus = "present" | "weak" | "missing";

export interface ReviewCheck {
  id: string;
  status: CheckStatus;
  note: string;
  quote: string | null;
  page: number | null;
  verified?: boolean;
}

export type FlagSeverity = "high" | "medium" | "low";

export interface ReviewFlag {
  severity: FlagSeverity;
  title: string;
  detail: string;
  quote: string | null;
  page: number | null;
  verified?: boolean;
}

export interface Review {
  kind: DocKind;
  title: string | null;
  vendor_name: string | null;
  customer_name: string | null;
  summary: string;
  terms: ReviewTerms;
  checks: ReviewCheck[];
  flags: ReviewFlag[];
}

/** What the engine hands back: the review plus how it was produced. */
export interface ReviewResult {
  review: Review;
  model: string;
  pageCount: number;
  /** Quotes the server could not find in the document. Shown, never hidden. */
  unverifiedCount: number;
}

export type ReviewErrorCode =
  | "not_configured"
  | "empty"
  | "too_large"
  | "unreadable"
  | "scanned"
  | "not_a_contract"
  | "bad_type"
  | "reader_failed"
  | "reader_busy"
  | "rate_limited"
  | "limit_reached";

export class ReviewError extends Error {
  constructor(public code: ReviewErrorCode, message: string) {
    super(message);
    this.name = "ReviewError";
  }
}

/** HTTP status for each failure, so every surface answers the same way. */
export const REVIEW_ERROR_STATUS: Record<ReviewErrorCode, number> = {
  not_configured: 503,
  empty: 400,
  too_large: 413,
  unreadable: 422,
  scanned: 422,
  not_a_contract: 422,
  bad_type: 415,
  reader_failed: 502,
  reader_busy: 503,
  rate_limited: 429,
  limit_reached: 402,
};
