"use client";

import { useEffect, useState } from "react";
import { analyticsEvents, captureJourneyFailure, trackEvent, trackFailure } from "@/lib/analytics-events";

export function AttestForm({ token, action }: { token: string; action: (formData: FormData) => Promise<void> }) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    try {
      trackEvent(analyticsEvents.attestationOpened);
    } catch (error) {
      captureJourneyFailure(error, analyticsEvents.attestationOpenFailed);
      trackFailure(analyticsEvents.attestationOpenFailed, "render_failed");
    }
  }, []);

  async function submit(formData: FormData) {
    setPending(true);
    setFailed(false);
    try {
      await action(formData);
      trackEvent(analyticsEvents.attestationSigned);
    } catch (error) {
      captureJourneyFailure(error, analyticsEvents.attestationSubmitFailed);
      trackFailure(analyticsEvents.attestationSubmitFailed, "submit_failed");
      setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <form action={submit} className="mt-6 space-y-3">
      <input type="hidden" name="token" value={token} />
      <input required name="name" placeholder="Your full name" className="w-full rounded-lg border border-line-strong bg-white px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none" />
      <input required name="email" type="email" placeholder="Your work email" className="w-full rounded-lg border border-line-strong bg-white px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none" />
      <label className="flex items-start gap-2 text-sm text-ink-soft">
        <input required type="checkbox" className="mt-0.5" /> I have read and agree to follow this AI usage policy.
      </label>
      {failed && <p role="alert" className="text-sm text-red-700">We could not record your acknowledgement. Please try again.</p>}
      <button disabled={pending} type="submit" className="w-full rounded-full bg-brand-700 px-4 py-2.5 font-semibold text-white disabled:opacity-60">{pending ? "Saving…" : "Acknowledge policy"}</button>
    </form>
  );
}
