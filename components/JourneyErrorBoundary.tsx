"use client";

import { Component, type ReactNode } from "react";
import { captureJourneyFailure, trackFailure, type AnalyticsEventName } from "@/lib/analytics-events";

/**
 * Wraps one journey step so a render or effect error inside it is not silent.
 * The error goes to Sentry (tagged with the failed event name, never the page
 * content) and a `*_failed` event with reason `render_error` goes to GA, so a
 * step that stops rendering is counted as a failure rather than as a bounce.
 *
 * React does not report an error that an error boundary catches, which is why
 * this captures it explicitly. The fallback is a plain notice with a reload
 * prompt, so the user is not left on a blank section.
 */
export class JourneyErrorBoundary extends Component<
  { failedEvent: AnalyticsEventName; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(error: unknown): void {
    captureJourneyFailure(error, this.props.failedEvent);
    trackFailure(this.props.failedEvent, "render_error");
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <p role="alert" className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-inset ring-amber-100">
        This section could not load. Reload the page to try again.
      </p>
    );
  }
}
