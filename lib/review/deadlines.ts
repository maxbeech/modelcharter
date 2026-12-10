// Deterministic date maths for an agreement's term. The model reports what the
// document says (a start date, a length in months, a notice period); this
// works out when the current term ends and the last day to give notice. A
// language model is never asked to do date arithmetic: a plausible but wrong
// deadline is worse than none.
//
// Conventions, stated so they can be checked:
// - A term of N months starting on D ends the day before the same date N months
//   later (12 months from 2026-01-15 ends 2027-01-14). A start on the 31st in a
//   shorter month clamps to that month's last day.
// - Notice must be received by the deadline, so the notice deadline is the term
//   end minus the notice period. Business days skip Saturdays and Sundays only;
//   public holidays are not counted, so the deadline errs early.
// - "today" is always passed in, so the maths is testable and never depends on
//   the server clock.

import type { NoticeUnit } from "./types";

export interface TermInput {
  effectiveDate: string | null;
  initialTermMonths: number | null;
  endDate: string | null;
  autoRenews: boolean | null;
  renewalMonths: number | null;
  notice: { amount: number; unit: NoticeUnit } | null;
}

export type TermState =
  | "active"          // in its term; the notice deadline (if any) is still ahead
  | "notice_closed"   // auto-renews and the notice deadline for this term has passed
  | "ending"          // does not renew; ends on termEnd
  | "ended"           // ended and does not renew
  | "unknown";        // not enough dates to say

export interface TermOutlook {
  state: TermState;
  /** Last day of the current term, after rolling through any renewals. */
  termEnd: string | null;
  /** Last day to give notice so the current term does not renew. */
  noticeBy: string | null;
  /** First day of the next term when it renews. */
  renewsOn: string | null;
  /** How many renewals were rolled through to reach the current term. */
  renewalsElapsed: number;
  /** What could not be worked out, in plain words. */
  gaps: string[];
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(s: unknown): s is string {
  if (typeof s !== "string" || !ISO.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

const toDate = (s: string) => new Date(`${s}T00:00:00Z`);
const toIso = (d: Date) => d.toISOString().slice(0, 10);

export function addDays(iso: string, days: number): string {
  const d = toDate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return toIso(d);
}

export function addMonths(iso: string, months: number): string {
  const d = toDate(iso);
  const day = d.getUTCDate();
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return toIso(target);
}

export function subtractBusinessDays(iso: string, days: number): string {
  const d = toDate(iso);
  let left = days;
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() - 1);
    const wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6) left--;
  }
  return toIso(d);
}

export function daysBetween(fromIso: string, toIso_: string): number {
  return Math.round((toDate(toIso_).getTime() - toDate(fromIso).getTime()) / 86_400_000);
}

/** Last day of a term of `months` that starts on `start`. */
export function termEndFrom(start: string, months: number): string {
  return addDays(addMonths(start, months), -1);
}

export function noticeDeadline(termEnd: string, notice: { amount: number; unit: NoticeUnit }): string {
  if (notice.unit === "months") return addMonths(termEnd, -notice.amount);
  if (notice.unit === "business_days") return subtractBusinessDays(termEnd, notice.amount);
  return addDays(termEnd, -notice.amount);
}

// A safety stop for the renewal roll-forward: a 1-month auto-renewing term
// that started decades ago is real, but thousands of iterations are not.
const MAX_RENEWALS = 1200;

export function outlook(input: TermInput, today: string): TermOutlook {
  const gaps: string[] = [];
  let termEnd: string | null = null;

  if (isIsoDate(input.endDate)) termEnd = input.endDate;
  else if (isIsoDate(input.effectiveDate) && input.initialTermMonths && input.initialTermMonths > 0) {
    termEnd = termEndFrom(input.effectiveDate, input.initialTermMonths);
  } else {
    gaps.push(input.effectiveDate ? "The length of the first term is not stated." : "No start date or end date is stated.");
  }

  if (!termEnd) return { state: "unknown", termEnd: null, noticeBy: null, renewsOn: null, renewalsElapsed: 0, gaps };

  // Renewals default to the first term's length only when the document says
  // nothing else; that is how "renews for successive terms" is normally read,
  // but it is reported as a gap so the user can confirm it.
  let renewal = input.renewalMonths && input.renewalMonths > 0 ? input.renewalMonths : null;
  if (input.autoRenews && !renewal) {
    if (input.initialTermMonths && input.initialTermMonths > 0) {
      renewal = input.initialTermMonths;
      gaps.push("The renewal length is not stated, so it is taken to match the first term.");
    } else {
      gaps.push("The renewal length is not stated.");
    }
  }
  if (input.autoRenews === null) gaps.push("The document does not say whether it renews automatically.");

  let renewalsElapsed = 0;
  if (input.autoRenews && renewal) {
    while (termEnd < today && renewalsElapsed < MAX_RENEWALS) {
      termEnd = termEndFrom(addDays(termEnd, 1), renewal);
      renewalsElapsed++;
    }
  }

  // An auto-renewing term with no known renewal length still renews at the end
  // of the current term; only once that date has passed is the cycle unknown.
  if (input.autoRenews && termEnd < today) {
    return { state: "unknown", termEnd, noticeBy: null, renewsOn: null, renewalsElapsed, gaps };
  }
  if (!input.autoRenews) {
    return { state: termEnd < today ? "ended" : "ending", termEnd, noticeBy: null, renewsOn: null, renewalsElapsed, gaps };
  }

  const renewsOn = addDays(termEnd, 1);
  if (!input.notice) {
    gaps.push("No notice period is stated for stopping the renewal.");
    return { state: "active", termEnd, noticeBy: null, renewsOn, renewalsElapsed, gaps };
  }
  const noticeBy = noticeDeadline(termEnd, input.notice);
  return { state: noticeBy < today ? "notice_closed" : "active", termEnd, noticeBy, renewsOn, renewalsElapsed, gaps };
}

/** The next date someone has to act on, with what it is. */
export function nextAction(o: TermOutlook, today: string): { date: string; what: "notice" | "renewal" | "end"; days: number } | null {
  if (o.state === "active" && o.noticeBy) return { date: o.noticeBy, what: "notice", days: daysBetween(today, o.noticeBy) };
  if ((o.state === "active" || o.state === "notice_closed") && o.renewsOn) return { date: o.renewsOn, what: "renewal", days: daysBetween(today, o.renewsOn) };
  if (o.state === "ending" && o.termEnd) return { date: o.termEnd, what: "end", days: daysBetween(today, o.termEnd) };
  return null;
}

/** Today's date in UTC as YYYY-MM-DD. The one place the clock is read. */
export function todayIso(now: Date = new Date()): string {
  return toIso(now);
}
