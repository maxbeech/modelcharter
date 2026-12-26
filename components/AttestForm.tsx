"use client";

import { analyticsEvents, reportAction, type ActionResult } from "@/lib/analytics-events";

/**
 * The staff sign-off form. The submit goes through `reportAction`, so the
 * recorded acknowledgement sends `attestation_signed` and a refused or thrown
 * one sends `attestation_submit_failed` with a reason code. The markup matches
 * the form it replaces; the server action revalidates the page on success.
 */
export function AttestForm({ token, defaultName, inputClass, action }: {
  token: string;
  defaultName: string;
  inputClass: string;
  action: (fd: FormData) => Promise<ActionResult>;
}) {
  return (
    <form action={(fd) => reportAction(
      () => action(fd),
      { ok: analyticsEvents.attestationSigned, failed: analyticsEvents.attestationSubmitFailed },
    ).then(() => undefined)} className="mt-6 space-y-3">
      <input type="hidden" name="token" value={token} />
      <input required name="name" defaultValue={defaultName} placeholder="Your full name" className={inputClass} />
      <input required name="email" type="email" placeholder="Your work email" className={inputClass} />
      <label className="flex items-start gap-2 text-sm text-ink-soft">
        <input required type="checkbox" className="mt-0.5" /> I have read and agree to follow this AI usage policy.
      </label>
      <button type="submit" className="w-full rounded-full bg-brand-700 px-4 py-2.5 font-semibold text-white transition-colors hover:bg-brand-800">Acknowledge policy</button>
    </form>
  );
}
