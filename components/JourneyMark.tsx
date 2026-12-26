"use client";

import { useEffect } from "react";
import { trackEvent, trackFailure, type AnalyticsEventName } from "@/lib/analytics-events";

/**
 * Records one journey event when it mounts: the success event, or a handled
 * failure with a short reason code when `reason` is given. Use it in a server
 * page where there is no click handler to attach the event to. Renders nothing.
 *
 * Runs once per mount (the deps are the event and reason, both stable for a
 * given page), so a re-render does not send the event again.
 */
export function JourneyMark({ event, reason }: { event: AnalyticsEventName; reason?: string }) {
  useEffect(() => {
    if (reason) trackFailure(event, reason);
    else trackEvent(event);
  }, [event, reason]);
  return null;
}
