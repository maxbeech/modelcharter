import { AppFrame } from "@/components/marketing";
import { checklistFor, KIND_LABELS } from "@/lib/review/checklists";
import { formatDate } from "@/lib/review/format";
import type { Review } from "@/lib/review/types";
import sample from "@/lib/review/samples/dropbox-dpa.json";

// The stored sample: a real review of Dropbox's published DPA, kept exactly as
// the engine returned it. Every marketing illustration of a review uses this,
// so no page shows invented findings.
export const SAMPLE = {
  ...sample,
  review: sample.review as unknown as Review,
};

const checklist = checklistFor(SAMPLE.review.kind);
export const SAMPLE_COUNTS = { present: 0, weak: 0, missing: 0 };
for (const item of checklist?.items ?? []) SAMPLE_COUNTS[SAMPLE.review.checks.find((c) => c.id === item.id)?.status ?? "missing"]++;

export function SampleReviewCard() {
  const { review } = SAMPLE;
  return (
    <div className="relative">
      <AppFrame title={`modelcharter.com / vendors / ${SAMPLE.vendor.toLowerCase()}`}>
        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-ink-faint">{KIND_LABELS[review.kind]} · {SAMPLE.pageCount} pages</p>
              <p className="mt-0.5 font-display text-lg font-semibold text-ink">{SAMPLE.vendor}</p>
            </div>
            {SAMPLE.unverifiedCount === 0 && (
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">Every quote found</span>
            )}
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <Stat n={SAMPLE_COUNTS.present} label="Covered" cls="text-emerald-700" />
            <Stat n={SAMPLE_COUNTS.weak} label="Weak" cls="text-amber-700" />
            <Stat n={SAMPLE_COUNTS.missing} label="Missing" cls="text-red-700" />
          </div>
          <ul className="mt-4 space-y-2">
            {review.flags.slice(0, 3).map((f) => (
              <li key={f.title} className="flex items-start gap-2.5 rounded-lg border border-line px-3 py-2.5">
                <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${f.severity === "high" ? "bg-red-500" : f.severity === "medium" ? "bg-amber-400" : "bg-slate-400"}`} />
                <span className="text-sm text-ink">{f.title}</span>
              </li>
            ))}
          </ul>
        </div>
      </AppFrame>
      <p className="mt-3 text-center text-xs text-ink-faint">
        A real review of <a href={SAMPLE.source} className="underline decoration-line-strong underline-offset-2" target="_blank" rel="noopener">Dropbox&apos;s published DPA</a>, run {formatDate(SAMPLE.reviewedOn)}.
      </p>
    </div>
  );
}

function Stat({ n, label, cls }: { n: number; label: string; cls: string }) {
  return (
    <div className="rounded-lg bg-paper py-2.5">
      <p className={`font-display text-2xl font-semibold ${cls}`}>{n}</p>
      <p className="text-[11px] font-medium text-ink-faint">{label}</p>
    </div>
  );
}
