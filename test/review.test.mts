// Agreement review: the pure parts. Dates, quote checking, model-output
// validation, reminders, formatting and the corrected-terms form. The model
// call itself is exercised by test/llm.test.mts and the E2E run.
import { eq, ok, done } from "./_assert.mts";
import { addMonths, addDays, subtractBusinessDays, termEndFrom, noticeDeadline, outlook, nextAction, isIsoDate } from "../lib/review/deadlines.ts";
import { locateQuote, normalize, verifyReview } from "../lib/review/verify.ts";
import { normalizeReview } from "../lib/review/normalize.ts";
import { reminderDue, termsFromReview, upcoming } from "../lib/review/upcoming.ts";
import { dateSummary, formatDate, formatMonths, formatNotice, relativeDays } from "../lib/review/format.ts";
import { parseTermsEdit } from "../lib/review/terms-edit.ts";
import { reminderEmail } from "../lib/review/reminders.ts";
import { ALL_CHECK_IDS, CHECKLISTS, checklistFor } from "../lib/review/checklists.ts";
import { REVIEW_SCHEMA, REVIEW_SYSTEM } from "../lib/review/schema.ts";
import { GUIDES } from "../lib/review/guides.ts";
import { ReviewError, type Review } from "../lib/review/types.ts";

// ── deadlines ───────────────────────────────────────────────────────────────
ok(isIsoDate("2026-02-28") && !isIsoDate("2026-02-30") && !isIsoDate("26-1-1"), "isIsoDate rejects impossible dates");
eq(addMonths("2026-01-31", 1), "2026-02-28", "addMonths clamps to month end");
eq(addDays("2026-12-31", 1), "2027-01-01", "addDays crosses the year");
eq(termEndFrom("2026-01-15", 12), "2027-01-14", "a 12-month term ends the day before the anniversary");
eq(subtractBusinessDays("2026-12-14", 1), "2026-12-11", "one business day before a Monday is the Friday");
eq(noticeDeadline("2026-12-31", { amount: 30, unit: "days" }), "2026-12-01", "30 days' notice");
eq(noticeDeadline("2026-12-31", { amount: 2, unit: "months" }), "2026-10-31", "2 months' notice");

const auto = { effectiveDate: "2024-03-01", initialTermMonths: 12, endDate: null, autoRenews: true, renewalMonths: 12, notice: { amount: 60, unit: "days" as const } };
const o1 = outlook(auto, "2026-12-10");
eq(o1.termEnd, "2027-02-28", "auto-renewing term rolls forward past today");
eq(o1.renewalsElapsed, 2, "two renewals elapsed");
eq(o1.noticeBy, "2026-12-30", "notice deadline is 60 days before term end");
eq(o1.state, "active", "still inside the notice window");
eq(nextAction(o1, "2026-12-10"), { date: "2026-12-30", what: "notice", days: 20 }, "next action is the notice deadline");
eq(outlook(auto, "2027-01-15").state, "notice_closed", "notice window closed after the deadline");
eq(outlook({ ...auto, autoRenews: false }, "2026-12-10").state, "ended", "a non-renewing term in the past has ended");
eq(outlook({ ...auto, autoRenews: false, effectiveDate: "2026-06-01" }, "2026-12-10").state, "ending", "a non-renewing term still running is ending");
const unknown = outlook({ effectiveDate: null, initialTermMonths: null, endDate: null, autoRenews: null, renewalMonths: null, notice: null }, "2026-12-10");
eq(unknown.state, "unknown", "no dates means unknown");
ok(unknown.gaps.length > 0, "unknown explains what is missing");
// E2E 2026-12-10: end date set, auto-renew yes, no renewal length. It still
// renews when the current term ends; it must not read "does not renew".
const endOnly = outlook({ effectiveDate: null, initialTermMonths: null, endDate: "2026-12-30", autoRenews: true, renewalMonths: null, notice: { amount: 30, unit: "days" } }, "2026-12-10");
eq([endOnly.state, endOnly.renewsOn, endOnly.noticeBy], ["notice_closed", "2026-12-31", "2026-11-30"], "auto-renewing term without a renewal length renews at term end");
eq(outlook({ effectiveDate: null, initialTermMonths: null, endDate: "2026-11-01", autoRenews: true, renewalMonths: null, notice: null }, "2026-12-10").state, "unknown", "past that term end the cycle is unknown");
const noRenewLen = outlook({ ...auto, renewalMonths: null }, "2026-12-10");
ok(noRenewLen.gaps.some((g) => g.includes("taken to match")), "missing renewal length is assumed and reported");
eq(outlook({ ...auto, effectiveDate: "1900-01-01", initialTermMonths: 1, renewalMonths: 1 }, "2026-12-10").renewalsElapsed, 1200, "renewal roll-forward stops at the safety limit");

// ── quote checking ──────────────────────────────────────────────────────────
const pages = ["This Agreement renews automatically for successive one-year terms.", "Either party may terminate with “sixty (60) days’ written notice” before the end of the term."];
eq(normalize("  Days’\n NOTICE—here "), "days' notice-here", "normalize folds case, quotes, dashes and spaces");
eq(locateQuote("renews automatically for successive", pages), 1, "finds a quote on page 1");
eq(locateQuote("\"sixty (60) days' written notice\"", pages), 2, "curly quotes match straight ones");
eq(locateQuote("one-year terms. Either party may terminate", pages), 1, "a quote across a page break is found on the page it starts");
eq(locateQuote("ninety days written notice", pages), null, "an invented quote is not found");
eq(locateQuote("renews", pages), null, "very short quotes are never counted as found");

// ── model output validation ─────────────────────────────────────────────────
const cite = (value: unknown, quote = "", page = 0) => ({ value, quote, page });
const raw = {
  is_agreement: true, kind: "commercial", title: "Order Form", vendor_name: "Acme", customer_name: null, summary: "An order form.",
  terms: {
    effective_date: cite("2026-02-30", "x"), initial_term_months: cite(12, "renews automatically for successive one-year terms", 2),
    end_date: cite(null), auto_renews: cite(true, "renews automatically for successive", 1), renewal_term_months: cite(500),
    notice: cite({ amount: 60, unit: "days" }, "sixty (60) days' written notice", 2), fees: cite(""), price_increase: cite(null), governing_law: cite("New York"),
  },
  checks: [
    { id: "com_term", status: "present", note: "Renews yearly.", quote: "renews automatically for successive one-year terms", page: 1 },
    { id: "com_term", status: "weak", note: "duplicate", quote: "", page: 0 },
    { id: "baa_safeguards", status: "present", note: "wrong kind", quote: "", page: 0 },
    { id: "com_notice", status: "missing", note: "Not stated.", quote: "made up", page: 3 },
    { id: "com_liability", status: "bogus", note: "", quote: "", page: 0 },
  ],
  flags: [{ severity: "low", title: "Low", detail: "d", quote: "", page: 0 }, { severity: "high", title: "High", detail: "d", quote: "ninety days written notice", page: 1 }],
};
const review = normalizeReview(raw);
eq(review.terms.effective_date.value, null, "an impossible date is dropped, not repaired");
eq(review.terms.renewal_term_months.value, null, "an out-of-range term is dropped");
eq(review.terms.fees.value, null, "empty strings become null");
eq(review.terms.end_date.quote, null, "an empty quote sentinel becomes null");
eq(review.terms.end_date.page, null, "a zero page sentinel becomes null");
eq(review.checks.map((c) => c.id), ["com_term", "com_notice"], "checks keep the kind's ids only, deduplicated, valid statuses only");
eq(review.checks[1].quote, null, "a missing check carries no quote");
eq(review.flags.map((f) => f.severity), ["high", "low"], "flags are sorted by severity");
let refused: unknown = null;
try { normalizeReview({ is_agreement: false }); } catch (e) { refused = e; }
ok(refused instanceof ReviewError && refused.code === "not_a_contract", "a non-agreement is refused");
eq(normalizeReview({ ...raw, kind: "poem" }).kind, "other", "an unknown kind becomes other");

const { review: verified, unverifiedCount } = verifyReview(review, pages);
eq(verified.terms.initial_term_months.page, 1, "a quote on the wrong page is moved to where it is");
eq(verified.terms.initial_term_months.verified, true, "and marked verified");
eq(verified.flags[0].verified, false, "an invented quote is marked unverified");
eq(unverifiedCount, 2, "unverified quotes are counted, including the quote kept for a dropped value");
eq(verified.terms.fees.verified, undefined, "a term with no quote is neither verified nor unverified");

// ── upcoming and reminders ──────────────────────────────────────────────────
const terms = termsFromReview(verified);
eq(terms.notice_amount, 60, "terms carry the notice period");
eq(terms.auto_renews, true, "terms carry auto-renewal");
const doc = { effective_date: "2026-01-01", end_date: "2026-12-31", auto_renews: true, renewal_months: 12, notice_amount: 30, notice_unit: "days" as const };
eq(reminderDue(doc, null, "2026-11-01"), { kind: "notice_30", dueDate: "2026-12-01" }, "30-day reminder at 30 days out");
eq(reminderDue(doc, null, "2026-11-24"), { kind: "notice_7", dueDate: "2026-12-01" }, "7-day reminder inside the last week");
eq(reminderDue(doc, null, "2026-10-01"), null, "no reminder more than 30 days out");
eq(reminderDue({ ...doc, auto_renews: false }, null, "2026-12-20"), { kind: "end_30", dueDate: "2026-12-31" }, "a non-renewing agreement reminds before it ends");
const list = upcoming([{ ...doc, id: "d1", vendor_id: "v1", file_name: "MSA.pdf", review: null }, { ...doc, id: "d2", vendor_id: "v2", file_name: "Old.pdf", review: null, end_date: "2020-01-01", auto_renews: false }], new Map([["v1", "Acme"]]), "2026-11-01", 120);
eq(list.map((u) => [u.vendorName, u.what, u.date, u.days]), [["Acme", "notice", "2026-12-01", 30]], "upcoming lists live deadlines only, with vendor names");

const email = reminderEmail([{ vendorId: "v1", vendorName: "Acme", fileName: "MSA.pdf", kind: "notice_7", dueDate: "2026-12-01" }], "2026-11-24", "https://www.modelcharter.com");
eq(email.subject, "Acme: last day to cancel in 7 days", "single-reminder subject names the vendor and the time left");
ok(email.markdown.includes("https://www.modelcharter.com/dashboard/vendors/v1") && email.markdown.includes("Dec 1, 2026"), "email links the vendor file and gives the date");
ok(!/[—–]/.test(email.markdown + email.subject), "email has no em or en dashes");
eq(reminderEmail([
  { vendorId: "a", vendorName: "A", fileName: "a", kind: "end_30", dueDate: "2026-12-20" },
  { vendorId: "b", vendorName: "B", fileName: "b", kind: "notice_7", dueDate: "2026-12-02" },
], "2026-11-30", "x").subject, "2 vendor deadlines coming up, the first in 2 days", "several reminders lead with the soonest");

// ── formatting ──────────────────────────────────────────────────────────────
eq(formatDate("2026-08-23"), "Aug 23, 2026", "dates read as US short dates");
eq(formatDate(null), "Not stated", "missing dates say so");
eq(formatMonths(24), "2 years", "whole years");
eq(formatMonths(1), "1 month", "singular month");
eq(formatNotice({ amount: 1, unit: "business_days" }), "1 business day", "singular notice unit");
eq([relativeDays(0), relativeDays(1), relativeDays(-3), relativeDays(9)], ["today", "tomorrow", "3 days ago", "in 9 days"], "relative days");
const ds = dateSummary(verified, "2026-12-10", doc);
eq(ds.headline, "The notice window has closed. It renews on Jan 1, 2027.", "headline uses corrected terms when given");
eq(dateSummary(verified, "2026-11-10", doc).headline, "To stop it renewing, give notice by Dec 1, 2026.", "headline names the notice deadline while it is open");
eq(dateSummary(normalizeReview({ is_agreement: true, kind: "dpa", summary: "s" }), "2026-12-10").state, "unknown", "a review with no dates is unknown");

// ── corrected terms form ────────────────────────────────────────────────────
const form = { effective_date: "2026-01-01", end_date: "2026-12-31", auto_renews: "yes", renewal_months: "12", notice_amount: "30", notice_unit: "business_days" };
eq(parseTermsEdit(form), { effective_date: "2026-01-01", end_date: "2026-12-31", auto_renews: true, renewal_months: 12, notice_amount: 30, notice_unit: "business_days" }, "valid form parses");
eq(parseTermsEdit({ ...form, end_date: "2025-12-31" }), null, "end before start is refused");
eq(parseTermsEdit({ ...form, renewal_months: "0" }), null, "a zero renewal term is refused");
eq(parseTermsEdit({ ...form, notice_amount: "2.5" }), null, "fractional notice is refused");
eq(parseTermsEdit({ ...form, effective_date: "", end_date: "", auto_renews: "", notice_amount: "", renewal_months: "" })?.notice_unit, null, "blank form clears everything");

// ── checklists, schema and guides agree ─────────────────────────────────────
eq(CHECKLISTS.baa.items.length, 12, "BAA checklist has the 12 164.504(e) items");
eq(CHECKLISTS.dpa.items.length, 9, "DPA checklist has the 9 Article 28 items");
eq(new Set(ALL_CHECK_IDS).size, ALL_CHECK_IDS.length, "check ids are unique");
eq(checklistFor("other"), null, "other documents have no checklist");
const schemaText = JSON.stringify(REVIEW_SCHEMA);
let unions = 0;
(function walk(n: unknown) {
  if (!n || typeof n !== "object") return;
  const o = n as Record<string, unknown>;
  if (Array.isArray(o.type) || Array.isArray(o.anyOf)) unions++;
  Object.values(o).forEach(walk);
})(REVIEW_SCHEMA);
ok(unions <= 16, `schema stays within the Claude API's 16 union-typed fields (has ${unions})`);
ok(ALL_CHECK_IDS.every((id) => schemaText.includes(id)), "schema enumerates every check id");
ok(ALL_CHECK_IDS.every((id) => REVIEW_SYSTEM.includes(id)), "prompt lists every check id");
eq(GUIDES.map((g) => g.checklist.kind), ["baa", "dpa"], "guides cover BAA and DPA");
ok(GUIDES.every((g) => !/[—–]/.test(JSON.stringify(g))), "guide copy has no em or en dashes");

// The stored landing-page sample is a real review in the current shape.
import sample from "../lib/review/samples/dropbox-dpa.json" with { type: "json" };
const s = normalizeReview({ ...(sample.review as unknown as Review), is_agreement: true });
eq(s.kind, "dpa", "the Dropbox sample still validates as a DPA");
ok(sample.source.startsWith("https://"), "the sample names its source");

done("review");
