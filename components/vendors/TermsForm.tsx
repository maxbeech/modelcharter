"use client";

import { useState, useTransition } from "react";
import { actionUpdateTerms } from "@/app/dashboard/vendors/actions";
import type { DocTerms } from "@/lib/review/upcoming";
import { btn } from "@/components/ui";

// Correct the dates the review found. Saving marks them as confirmed, and the
// reminders follow the corrected values from then on.

const field = "w-full rounded-lg border border-line-strong bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand-400";

export function TermsForm({ vendorId, documentId, terms, confirmed }: { vendorId: string; documentId: string; terms: DocTerms; confirmed: boolean }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  function submit(formData: FormData) {
    setMessage(null);
    start(async () => {
      try {
        const res = await actionUpdateTerms(formData);
        setMessage(res.ok
          ? { ok: true, text: "Saved. Reminders now use these dates." }
          : { ok: false, text: res.reason === "invalid" ? "Check the dates: the end can't be before the start, and numbers must be whole." : "That did not save. Try again." });
        if (res.ok) setOpen(false);
      } catch {
        setMessage({ ok: false, text: "That did not save. Try again." });
      }
    });
  }

  return (
    <div className="mt-6 border-t border-line pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-soft">
          {confirmed ? <><span className="font-medium text-emerald-700">Reminders use your dates.</span> The values above are what the document says.</> : "Dates as read from the document."}
          {message && <span className={`ml-2 ${message.ok ? "text-emerald-700" : "text-red-700"}`} role="status">{message.text}</span>}
        </p>
        {!open && <button type="button" onClick={() => setOpen(true)} className="text-sm font-medium text-brand-700 hover:text-brand-900">Correct the dates</button>}
      </div>
      {open && (
        <form action={submit} className="mt-4 grid gap-4 rise-in sm:grid-cols-3">
          <input type="hidden" name="vendor_id" value={vendorId} />
          <input type="hidden" name="document_id" value={documentId} />
          <label className="text-xs font-medium text-ink-faint">Start date
            <input type="date" name="effective_date" defaultValue={terms.effective_date ?? ""} className={`mt-1 ${field}`} />
          </label>
          <label className="text-xs font-medium text-ink-faint">End of current term
            <input type="date" name="end_date" defaultValue={terms.end_date ?? ""} className={`mt-1 ${field}`} />
          </label>
          <label className="text-xs font-medium text-ink-faint">Renews automatically
            <select name="auto_renews" defaultValue={terms.auto_renews == null ? "" : terms.auto_renews ? "yes" : "no"} className={`mt-1 ${field}`}>
              <option value="">Not sure</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </label>
          <label className="text-xs font-medium text-ink-faint">Renewal term (months)
            <input type="number" min={1} max={120} name="renewal_months" defaultValue={terms.renewal_months ?? ""} className={`mt-1 ${field}`} />
          </label>
          <label className="text-xs font-medium text-ink-faint">Notice needed
            <input type="number" min={0} max={730} name="notice_amount" defaultValue={terms.notice_amount ?? ""} className={`mt-1 ${field}`} />
          </label>
          <label className="text-xs font-medium text-ink-faint">Counted in
            <select name="notice_unit" defaultValue={terms.notice_unit ?? "days"} className={`mt-1 ${field}`}>
              <option value="days">Days</option>
              <option value="business_days">Business days</option>
              <option value="months">Months</option>
            </select>
          </label>
          <div className="flex items-center gap-3 sm:col-span-3">
            <button type="submit" disabled={pending} className={btn("primary")}>{pending ? "Saving" : "Save dates"}</button>
            <button type="button" onClick={() => setOpen(false)} className={btn("ghost")}>Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}
