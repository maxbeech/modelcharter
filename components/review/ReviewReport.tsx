import { checklistFor, KIND_LABELS } from "@/lib/review/checklists";
import { dateSummary, formatDate, formatTerm, nextWhatLabel, relativeDays, TERM_LABELS, TERM_ORDER, type DateSummary } from "@/lib/review/format";
import type { CheckStatus, FlagSeverity, Review } from "@/lib/review/types";

// The one review screen. Used by the free agreement checker and by a vendor's
// file, so both always show the same thing. No hooks: it renders on the server
// or in the browser. Every quote carries its page and whether it was found in
// the document, so nothing reads as more certain than it is.

export interface ReviewReportProps {
  review: Review;
  pageCount: number | null;
  unverifiedCount: number;
  today: string;
  /** Dates as stored for a vendor's document, when someone corrected them. */
  dates?: DateSummary;
  /** Slot under the key dates, e.g. the "correct these dates" form. */
  datesFooter?: React.ReactNode;
}

const STATUS: Record<CheckStatus, { label: string; dot: string; text: string }> = {
  present: { label: "Covered", dot: "bg-emerald-500", text: "text-emerald-800" },
  weak: { label: "Weak", dot: "bg-amber-400", text: "text-amber-800" },
  missing: { label: "Missing", dot: "bg-red-500", text: "text-red-800" },
};

const SEVERITY: Record<FlagSeverity, { label: string; cls: string }> = {
  high: { label: "High", cls: "bg-red-50 text-red-800 ring-red-200" },
  medium: { label: "Medium", cls: "bg-amber-50 text-amber-800 ring-amber-200" },
  low: { label: "Low", cls: "bg-slate-50 text-slate-700 ring-slate-200" },
};

export function ReviewReport({ review, pageCount, unverifiedCount, today, dates, datesFooter }: ReviewReportProps) {
  const summary = dates ?? dateSummary(review, today);
  const checklist = checklistFor(review.kind);
  const checks = checklist
    ? checklist.items.map((item) => ({ item, check: review.checks.find((c) => c.id === item.id) ?? null }))
    : [];
  const counts = { present: 0, weak: 0, missing: 0 };
  for (const { check } of checks) counts[check?.status ?? "missing"]++;
  const parties = [review.vendor_name, review.customer_name].filter(Boolean).join(" and ");

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-line bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-ink-faint">
          <span className="rounded-full bg-brand-50 px-2.5 py-1 font-semibold text-brand-700">{KIND_LABELS[review.kind]}</span>
          {pageCount ? <span>{pageCount} {pageCount === 1 ? "page" : "pages"}</span> : null}
          {parties && <span>· {parties}</span>}
        </div>
        <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight text-ink sm:text-[1.7rem]">
          {review.title ?? (review.vendor_name ? `${review.vendor_name} agreement` : "Your agreement")}
        </h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-ink-soft">{review.summary}</p>
        {unverifiedCount > 0 && (
          <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-inset ring-amber-200">
            {unverifiedCount === 1 ? "One quote below" : `${unverifiedCount} quotes below`} could not be matched word for word in the document. Check {unverifiedCount === 1 ? "it" : "them"} against the original before relying on {unverifiedCount === 1 ? "it" : "them"}.
          </p>
        )}
      </header>

      <section aria-labelledby="dates-h" className="rounded-2xl border border-line bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 id="dates-h" className="text-sm font-semibold uppercase tracking-[0.14em] text-ink-faint">Key dates</h3>
            <p className="mt-2 text-lg font-medium text-ink">{summary.headline}</p>
          </div>
          {summary.next && (
            <div className="rounded-xl bg-brand-50 px-4 py-3 text-right">
              <p className="text-xs font-medium text-brand-700">{nextWhatLabel(summary.next.what)}</p>
              <p className="font-display text-xl font-semibold text-brand-900">{formatDate(summary.next.date)}</p>
              <p className="text-xs text-brand-700">{relativeDays(summary.next.days)}</p>
            </div>
          )}
        </div>
        <dl className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          {TERM_ORDER.map((key) => {
            const term = review.terms[key];
            return (
              <div key={key} className="min-w-0">
                <dt className="text-xs font-medium text-ink-faint">{TERM_LABELS[key]}</dt>
                <dd className={`mt-1 text-[15px] ${term.value == null ? "text-ink-faint" : "font-medium text-ink"}`}>{term.value == null && term.quote ? "No fixed value. See the wording" : formatTerm(key, review.terms)}</dd>
                {term.quote && <Quote quote={term.quote} page={term.page} verified={term.verified} />}
              </div>
            );
          })}
        </dl>
        {summary.state !== "unknown" && summary.outlook.gaps.length > 0 && (
          <ul className="mt-6 space-y-1 border-t border-line pt-4 text-sm text-ink-soft">
            {summary.outlook.gaps.map((g) => <li key={g}>{g}</li>)}
          </ul>
        )}
        {datesFooter}
      </section>

      {checklist && (
        <section aria-labelledby="checks-h" className="rounded-2xl border border-line bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h3 id="checks-h" className="text-sm font-semibold uppercase tracking-[0.14em] text-ink-faint">Checklist</h3>
              <p className="mt-1 text-sm text-ink-soft">Checked against {checklist.basis}.</p>
            </div>
            <p className="text-sm text-ink-soft">
              <span className="font-semibold text-emerald-700">{counts.present} covered</span>
              <span className="mx-1.5 text-ink-faint">·</span>
              <span className="font-semibold text-amber-700">{counts.weak} weak</span>
              <span className="mx-1.5 text-ink-faint">·</span>
              <span className="font-semibold text-red-700">{counts.missing} missing</span>
            </p>
          </div>
          <ul className="mt-5 divide-y divide-line">
            {checks.map(({ item, check }) => {
              const status = STATUS[check?.status ?? "missing"];
              return (
                <li key={item.id} className="grid gap-1 py-4 sm:grid-cols-[13rem_1fr] sm:gap-6">
                  <div className="flex items-start gap-2.5">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${status.dot}`} aria-hidden />
                    <div>
                      <p className="text-sm font-semibold text-ink">{item.label}</p>
                      <p className={`text-xs font-medium ${status.text}`}>{status.label}{item.cite ? <span className="font-normal text-ink-faint"> · {item.cite}</span> : null}</p>
                    </div>
                  </div>
                  <div className="min-w-0 pl-[1.125rem] sm:pl-0">
                    <p className="text-sm leading-relaxed text-ink-soft">{check?.note ?? "Not addressed in the document."}</p>
                    {check?.quote && <Quote quote={check.quote} page={check.page} verified={check.verified} />}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {review.flags.length > 0 && (
        <section aria-labelledby="flags-h" className="rounded-2xl border border-line bg-white p-6 sm:p-8">
          <h3 id="flags-h" className="text-sm font-semibold uppercase tracking-[0.14em] text-ink-faint">Worth a closer look</h3>
          <ul className="mt-5 space-y-5">
            {review.flags.map((f, i) => (
              <li key={i} className="flex gap-4">
                <span className={`mt-0.5 h-fit shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${SEVERITY[f.severity].cls}`}>{SEVERITY[f.severity].label}</span>
                <div className="min-w-0">
                  <p className="font-semibold text-ink">{f.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-ink-soft">{f.detail}</p>
                  {f.quote && <Quote quote={f.quote} page={f.page} verified={f.verified} />}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-xs leading-relaxed text-ink-faint">
        This is an automated reading of the document, not legal advice. Dates are worked out from the terms quoted above. Check anything important against the original.
      </p>
    </div>
  );
}

function Quote({ quote, page, verified }: { quote: string; page: number | null; verified?: boolean }) {
  return (
    <figure className="mt-2 border-l-2 border-line-strong pl-3">
      <blockquote className="text-[13px] italic leading-relaxed text-ink-soft">&ldquo;{quote}&rdquo;</blockquote>
      <figcaption className="mt-1 flex items-center gap-2 text-[11px] text-ink-faint">
        {page ? <span>Page {page}</span> : null}
        {verified === false
          ? <span className="font-medium text-amber-700">Not found word for word</span>
          : verified ? <span className="inline-flex items-center gap-1 text-emerald-700"><Tick />Found in document</span> : null}
      </figcaption>
    </figure>
  );
}

function Tick() {
  return <svg width="10" height="10" viewBox="0 0 24 24" fill="none" aria-hidden><path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
