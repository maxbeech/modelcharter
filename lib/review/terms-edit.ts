// Parse the "correct the dates" form. Pure, so it is tested without a database.

import { isIsoDate } from "./deadlines";
import type { DocTerms } from "./upcoming";
import type { NoticeUnit } from "./types";

export interface TermsEdit {
  effective_date: string;
  end_date: string;
  auto_renews: string;
  renewal_months: string;
  notice_amount: string;
  notice_unit: string;
}

/** Parse the corrected-terms form. Returns null when any value is invalid. */
export function parseTermsEdit(e: TermsEdit): DocTerms | null {
  const date = (v: string) => (v.trim() === "" ? null : isIsoDate(v.trim()) ? v.trim() : undefined);
  const int = (v: string, max: number) => {
    if (v.trim() === "") return null;
    const n = Number(v);
    return Number.isInteger(n) && n >= 0 && n <= max ? n : undefined;
  };
  const effective = date(e.effective_date);
  const end = date(e.end_date);
  const renewal = int(e.renewal_months, 120);
  const notice = int(e.notice_amount, 730);
  const unit = (["days", "business_days", "months"] as NoticeUnit[]).find((u) => u === e.notice_unit) ?? null;
  const auto = e.auto_renews === "yes" ? true : e.auto_renews === "no" ? false : null;
  if (effective === undefined || end === undefined || renewal === undefined || notice === undefined) return null;
  if (renewal === 0) return null;
  if (effective && end && end < effective) return null;
  return { effective_date: effective, end_date: end, auto_renews: auto, renewal_months: renewal, notice_amount: notice, notice_unit: notice === null ? null : unit ?? "days" };
}
