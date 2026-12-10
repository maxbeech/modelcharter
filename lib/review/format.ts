// Plain-English formatting for review values. Pure, so the report renders the
// same on the server, in the browser and in the reminder email.

import { outlook, nextAction, type TermOutlook } from "./deadlines";
import { termInput, termsFromReview } from "./upcoming";
import type { NoticeUnit, Review, ReviewTerms } from "./types";

const DATE_FMT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

/** "Aug 23, 2026" from "2026-08-23". */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "Not stated";
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : DATE_FMT.format(d);
}

const UNIT_WORD: Record<NoticeUnit, [string, string]> = {
  days: ["day", "days"],
  business_days: ["business day", "business days"],
  months: ["month", "months"],
};

export function formatNotice(n: { amount: number; unit: NoticeUnit } | null | undefined): string {
  if (!n) return "Not stated";
  const [one, many] = UNIT_WORD[n.unit];
  return `${n.amount} ${n.amount === 1 ? one : many}`;
}

export function formatMonths(m: number | null | undefined): string {
  if (m == null) return "Not stated";
  if (m % 12 === 0) return m === 12 ? "1 year" : `${m / 12} years`;
  return m === 1 ? "1 month" : `${m} months`;
}

/** "in 12 days", "today", "3 days ago". */
export function relativeDays(days: number): string {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days === -1) return "yesterday";
  return days > 0 ? `in ${days} days` : `${-days} days ago`;
}

export type TermKey = keyof ReviewTerms;

export const TERM_LABELS: Record<TermKey, string> = {
  effective_date: "Start date",
  initial_term_months: "First term",
  end_date: "End date",
  auto_renews: "Renews automatically",
  renewal_term_months: "Renewal term",
  notice: "Notice to cancel",
  fees: "Fees",
  price_increase: "Price increases",
  governing_law: "Governing law",
};

export const TERM_ORDER: TermKey[] = ["effective_date", "initial_term_months", "end_date", "auto_renews", "renewal_term_months", "notice", "fees", "price_increase", "governing_law"];

export function formatTerm(key: TermKey, terms: ReviewTerms): string {
  switch (key) {
    case "effective_date":
    case "end_date":
      return formatDate(terms[key].value);
    case "initial_term_months":
    case "renewal_term_months":
      return formatMonths(terms[key].value);
    case "auto_renews":
      return terms.auto_renews.value == null ? "Not stated" : terms.auto_renews.value ? "Yes" : "No";
    case "notice":
      return formatNotice(terms.notice.value);
    default:
      return terms[key].value ?? "Not stated";
  }
}

const STATE_LABEL: Record<TermOutlook["state"], string> = {
  active: "In its term",
  notice_closed: "Renewing",
  ending: "Ending",
  ended: "Ended",
  unknown: "Dates unclear",
};

export interface DateSummary {
  state: TermOutlook["state"];
  stateLabel: string;
  outlook: TermOutlook;
  next: { date: string; what: "notice" | "renewal" | "end"; days: number } | null;
  /** One sentence on what to do and by when. */
  headline: string;
}

const WHAT_LABEL = { notice: "Last day to cancel", renewal: "Renews", end: "Ends" } as const;
export const nextWhatLabel = (w: "notice" | "renewal" | "end") => WHAT_LABEL[w];

/** The dates that matter, worked out from the review's terms (or corrected ones). */
export function dateSummary(review: Pick<Review, "terms">, today: string, override?: Parameters<typeof termInput>[0]): DateSummary {
  const o = outlook(termInput(override ?? termsFromReview(review as Review), review), today);
  const next = nextAction(o, today);
  let headline: string;
  if (o.state === "unknown") headline = "We could not work out the dates from this document. Add them yourself to get reminders.";
  else if (o.state === "ended") headline = `This agreement ended on ${formatDate(o.termEnd)}.`;
  else if (o.state === "ending") headline = `Ends on ${formatDate(o.termEnd)} and does not renew.`;
  else if (o.state === "notice_closed") headline = `The notice window has closed. It renews on ${formatDate(o.renewsOn)}.`;
  else if (o.noticeBy) headline = `To stop it renewing, give notice by ${formatDate(o.noticeBy)}.`;
  else headline = `Renews on ${formatDate(o.renewsOn)}. No notice period is stated.`;
  return { state: o.state, stateLabel: STATE_LABEL[o.state], outlook: o, next, headline };
}
