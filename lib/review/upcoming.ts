// From stored agreement terms to "what is coming up". Pure, and shared by the
// vendor list, the vendor file, the dashboard overview and the reminder cron,
// so every surface shows the same dates.

import { nextAction, outlook, daysBetween, type TermInput, type TermOutlook } from "./deadlines";
import type { NoticeUnit, Review } from "./types";

/** The stored columns of a vendor_documents row that decide its dates. */
export interface DocTerms {
  effective_date: string | null;
  end_date: string | null;
  auto_renews: boolean | null;
  renewal_months: number | null;
  notice_amount: number | null;
  notice_unit: NoticeUnit | null;
}

/** The first term's length lives only in the review; everything else is a column. */
export function termInput(doc: DocTerms, review: Pick<Review, "terms"> | null): TermInput {
  return {
    effectiveDate: doc.effective_date,
    initialTermMonths: review?.terms.initial_term_months.value ?? null,
    endDate: doc.end_date,
    autoRenews: doc.auto_renews,
    renewalMonths: doc.renewal_months,
    notice: doc.notice_amount !== null && doc.notice_unit ? { amount: doc.notice_amount, unit: doc.notice_unit } : null,
  };
}

/** The column values a fresh review sets. A person's later correction overwrites them. */
export function termsFromReview(review: Review): DocTerms {
  const t = review.terms;
  // When the document states a start date and a first-term length but no end
  // date, the end date is computed (deterministically), never asked of the model.
  return {
    effective_date: t.effective_date.value,
    end_date: t.end_date.value,
    auto_renews: t.auto_renews.value,
    renewal_months: t.renewal_term_months.value,
    notice_amount: t.notice.value?.amount ?? null,
    notice_unit: t.notice.value?.unit ?? null,
  };
}

export interface Upcoming {
  documentId: string;
  vendorId: string;
  vendorName: string;
  fileName: string;
  date: string;
  days: number;
  what: "notice" | "renewal" | "end";
}

export interface DocForUpcoming extends DocTerms {
  id: string;
  vendor_id: string;
  file_name: string;
  review: Pick<Review, "terms"> | null;
}

/** Everything due within `horizonDays`, soonest first. */
export function upcoming(docs: DocForUpcoming[], vendorNames: Map<string, string>, today: string, horizonDays = 120): Upcoming[] {
  const out: Upcoming[] = [];
  for (const d of docs) {
    const o: TermOutlook = outlook(termInput(d, d.review), today);
    const next = nextAction(o, today);
    if (!next || next.days < 0 || next.days > horizonDays) continue;
    out.push({ documentId: d.id, vendorId: d.vendor_id, vendorName: vendorNames.get(d.vendor_id) ?? "Vendor", fileName: d.file_name, date: next.date, days: next.days, what: next.what });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

export type ReminderKind = "notice_30" | "notice_7" | "end_30" | "end_7";

/**
 * Which reminder, if any, is due today for one agreement. A reminder fires once
 * per window: 30 days out (8 to 30 days left) and 7 days out (0 to 7 days
 * left). The cron records each one so it never sends twice.
 */
export function reminderDue(doc: DocTerms, review: Pick<Review, "terms"> | null, today: string): { kind: ReminderKind; dueDate: string } | null {
  const o = outlook(termInput(doc, review), today);
  const target = o.state === "active" && o.noticeBy ? { date: o.noticeBy, base: "notice" as const }
    : o.state === "ending" && o.termEnd ? { date: o.termEnd, base: "end" as const }
    : null;
  if (!target) return null;
  const days = daysBetween(today, target.date);
  if (days < 0 || days > 30) return null;
  return { kind: `${target.base}_${days <= 7 ? 7 : 30}` as ReminderKind, dueDate: target.date };
}
