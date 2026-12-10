"use client";

import { useState, useTransition } from "react";
import { actionDeleteVendor, actionUpdateVendor } from "@/app/dashboard/vendors/actions";
import { btn } from "@/components/ui";

// The vendor's own details: status, owner, cost, notes. Collapsed by default so
// the page leads with the agreements.

export const STATUS_LABELS: Record<string, string> = { evaluating: "Evaluating", active: "Active", offboarding: "Offboarding", ended: "Ended" };

interface VendorFields { id: string; name: string; website: string | null; status: string; annual_cost: number | null; owner: string | null; notes: string | null }

const field = "w-full rounded-lg border border-line-strong bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand-400";

export function VendorDetails({ vendor }: { vendor: VendorFields }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function submit(formData: FormData) {
    setError(null);
    start(async () => {
      const res = await actionUpdateVendor(formData).catch(() => ({ ok: false, reason: "save_failed" }));
      if (res.ok) setOpen(false);
      else setError(res.reason === "invalid" ? "Check the name and the annual cost." : "That did not save. Try again.");
    });
  }

  if (!open) {
    return <button type="button" onClick={() => setOpen(true)} className={btn("secondary")}>Edit details</button>;
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/30 p-4 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-labelledby="vendor-edit-h" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
      <form action={submit} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl rise-in">
        <h2 id="vendor-edit-h" className="font-display text-lg font-semibold text-ink">Vendor details</h2>
        <input type="hidden" name="id" value={vendor.id} />
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-medium text-ink-faint sm:col-span-2">Name
            <input name="name" required maxLength={120} defaultValue={vendor.name} className={`mt-1 ${field}`} />
          </label>
          <label className="text-xs font-medium text-ink-faint">Website
            <input name="website" maxLength={300} defaultValue={vendor.website ?? ""} className={`mt-1 ${field}`} />
          </label>
          <label className="text-xs font-medium text-ink-faint">Status
            <select name="status" defaultValue={vendor.status} className={`mt-1 ${field}`}>
              {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <label className="text-xs font-medium text-ink-faint">Annual cost (USD)
            <input name="annual_cost" inputMode="decimal" defaultValue={vendor.annual_cost ?? ""} className={`mt-1 ${field}`} />
          </label>
          <label className="text-xs font-medium text-ink-faint">Owner
            <input name="owner" maxLength={120} defaultValue={vendor.owner ?? ""} placeholder="Who looks after it" className={`mt-1 ${field}`} />
          </label>
          <label className="text-xs font-medium text-ink-faint sm:col-span-2">Notes
            <textarea name="notes" rows={3} maxLength={4000} defaultValue={vendor.notes ?? ""} className={`mt-1 ${field}`} />
          </label>
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="submit" formAction={actionDeleteVendor} formNoValidate
            onClick={(e) => { if (!window.confirm(`Delete ${vendor.name} and all its documents? This cannot be undone.`)) e.preventDefault(); }}
            className="text-sm font-medium text-red-700 hover:text-red-900"
          >Delete vendor</button>
          <div className="flex gap-2">
            <button type="button" onClick={() => setOpen(false)} className={btn("ghost")}>Cancel</button>
            <button type="submit" disabled={pending} className={btn("primary")}>{pending ? "Saving" : "Save"}</button>
          </div>
        </div>
      </form>
    </div>
  );
}
