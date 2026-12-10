"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { actionCreateVendor } from "@/app/dashboard/vendors/actions";
import { analyticsEvents, captureJourneyFailure, trackEvent, trackFailure } from "@/lib/analytics-events";
import { LIMITS, PRO } from "@/lib/site";
import { btn } from "@/components/ui";

const MESSAGES: Record<string, string> = {
  limit_reached: `The free plan holds ${LIMITS.freeVendors} vendors.`,
  invalid: "Give the vendor a name.",
  save_failed: "That did not save. Try again.",
  no_workspace: "Your workspace is not ready. Reload the page.",
};

export function AddVendorForm({ atLimit }: { atLimit: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [limitHit, setLimitHit] = useState(atLimit);

  function submit(formData: FormData) {
    setError(null);
    start(async () => {
      try {
        const res = await actionCreateVendor(formData);
        if (res.ok && res.id) {
          trackEvent(analyticsEvents.vendorCreated);
          router.push(`/dashboard/vendors/${res.id}`);
          return;
        }
        trackFailure(analyticsEvents.vendorCreateFailed, res.reason);
        if (res.reason === "limit_reached") setLimitHit(true);
        setError(MESSAGES[res.reason ?? ""] ?? MESSAGES.save_failed);
      } catch (err) {
        captureJourneyFailure(err, analyticsEvents.vendorCreateFailed);
        trackFailure(analyticsEvents.vendorCreateFailed, "request_failed");
        setError(MESSAGES.save_failed);
      }
    });
  }

  if (limitHit) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50 px-5 py-4">
        <p className="text-sm text-ink">
          <span className="font-semibold">You have {LIMITS.freeVendors} vendors, the free limit.</span>{" "}
          <span className="text-ink-soft">{PRO.name} keeps a file on every vendor for ${PRO.price} a month.</span>
        </p>
        <Link href="/dashboard/billing" className={btn("primary")}>Upgrade to {PRO.name}</Link>
      </div>
    );
  }

  return (
    <div>
    <form action={submit} className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-2 sm:flex-row sm:items-center">
      <label htmlFor="vendor-name" className="sr-only">Vendor name</label>
      <input id="vendor-name" name="name" required maxLength={120} placeholder="Vendor name, e.g. Dropbox" autoComplete="off"
        className="min-w-0 flex-1 rounded-xl px-4 py-2.5 text-sm text-ink outline-none placeholder:text-ink-faint focus:bg-paper" />
      <label htmlFor="vendor-site" className="sr-only">Website (optional)</label>
      <input id="vendor-site" name="website" maxLength={300} placeholder="Website (optional)" autoComplete="off"
        className="min-w-0 rounded-xl px-4 py-2.5 text-sm text-ink outline-none placeholder:text-ink-faint focus:bg-paper sm:w-56" />
      <button type="submit" disabled={pending} className={btn("primary")}>{pending ? "Adding" : "Add vendor"}</button>
    </form>
    {error && <p role="alert" className="mt-2 px-1 text-sm text-red-700">{error}</p>}
    </div>
  );
}
