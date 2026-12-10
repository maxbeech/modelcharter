"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import type { AuthState } from "@/app/auth-actions";
import { analyticsEvents, guardJourneyRequest, identifyJourney, trackEvent, trackFailure } from "@/lib/analytics-events";

// Email + password form for login/signup. Uses useActionState so server-side
// validation errors render inline without losing the page.
export function AuthForm({
  mode,
  action,
  plan,
}: {
  mode: "login" | "signup";
  action: (prev: AuthState, fd: FormData) => Promise<AuthState>;
  /** A purchase to continue with after auth (only ever a sellable plan id). */
  plan?: string | null;
}) {
  const failed = mode === "signup" ? analyticsEvents.signUpFailed : analyticsEvents.loginFailed;
  // A thrown request becomes an inline error plus `*_failed` and a Sentry capture,
  // instead of reaching the route error boundary with no journey event.
  const guarded = useMemo(
    () => (prev: AuthState, fd: FormData) => guardJourneyRequest(() => action(prev, fd), failed, "Something went wrong. Try again in a moment."),
    [action, failed],
  );
  const [state, formAction, pending] = useActionState(guarded, {});
  // Kept in state so a failed attempt does not wipe the email (React resets
  // uncontrolled fields after a form action).
  const [email, setEmail] = useState("");

  // A successful sign-in or sign-up redirects to the dashboard, which sends
  // `login` / `sign_up` there. The results that stay on this page are the
  // "confirm your email" notice (a new account, so `sign_up` and identity) and
  // the failures.
  useEffect(() => {
    if (state.notice && state.analytics) {
      identifyJourney(state.analytics);
      trackEvent(analyticsEvents.signUp, { method: "email" });
    } else if (state.error) {
      trackFailure(failed, state.reason, { method: "email" });
    }
  }, [state, failed]);

  return (
    <form action={formAction} className="space-y-4">
      {plan && <input type="hidden" name="plan" value={plan} />}
      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-ink">Work email</label>
        <input id="email" name="email" type="email" required autoComplete="email" placeholder="you@company.com"
          value={email} onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-lg border border-line-strong bg-white px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none" />
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-ink">Password</label>
        <input id="password" name="password" type="password" required minLength={8}
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
          className="w-full rounded-lg border border-line-strong bg-white px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none" />
      </div>
      <button type="submit" disabled={pending}
        className="w-full rounded-full bg-brand-700 px-4 py-2.5 font-semibold text-white transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60">
        {pending ? "Just a moment…" : plan ? (mode === "signup" ? "Create account and continue" : "Log in and continue") : mode === "signup" ? "Create account" : "Log in"}
      </button>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state.notice && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 ring-1 ring-inset ring-emerald-100">{state.notice}</p>}
    </form>
  );
}
