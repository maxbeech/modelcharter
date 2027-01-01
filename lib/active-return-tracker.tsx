/** Mount inside the same configuration and consent boundary as the Google tag. */
"use client";
import { useEffect } from "react";
import { observeActiveReturns } from "./analytics-return-browser";
import { analyticsConsentGranted, currentCookieHeader } from "./analytics-consent";
import { analyticsEvents, captureJourneyFailure, trackFailure } from "./analytics-events";

type AnalyticsWindow = Window & { dataLayer?: unknown[] };
function queue(..._command: unknown[]): void {
  void _command;
  const target = window as AnalyticsWindow;
  target.dataLayer ??= [];
  // gtag drains Arguments objects; arrays are silently ignored by Google.
  // eslint-disable-next-line prefer-rest-params
  target.dataLayer.push(arguments);
}

export function ActiveReturnTracker({ measurementId }: { measurementId: string }) {
  useEffect(() => {
    if (!measurementId) return;
    try { return observeActiveReturns({
      storage: window.localStorage, document, now: () => Date.now(),
      consented: () => analyticsConsentGranted(currentCookieHeader()),
      send: (event, params) => { queue("event", event, { ...params, send_to: measurementId }); return true; },
      onError: error => {
        captureJourneyFailure(error, analyticsEvents.activeReturnFailed);
        trackFailure(analyticsEvents.activeReturnFailed, "measurement_failed");
      },
    }); } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      captureJourneyFailure(failure, analyticsEvents.activeReturnFailed);
      trackFailure(analyticsEvents.activeReturnFailed, "storage_unavailable");
    }
  }, [measurementId]);
  return null;
}
