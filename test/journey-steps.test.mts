// Journey steps that had no emit site: staff sign-off (attestation_opened,
// attestation_signed and their failures) and the free risk assessment
// (risk_assessment_viewed, risk_assessment_exported and their failures). Checks
// the registered names, the reportAction outcomes, the error boundary's capture
// and GA event, and that each page or component is wired to its event. Source
// checks read the files so a step that silently loses its tracker fails here.
process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "G-TEST12345";

import { readFileSync } from "node:fs";

const { eq, ok, done } = await import("./_assert.mts");
const { analyticsEvents, reportAction, trackEvent, trackFailure, failureReason } = await import("../lib/analytics-events.ts");
const { JourneyErrorBoundary } = await import("../components/JourneyErrorBoundary.tsx");

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");

/** Fresh dataLayer per check; gtag's queued commands are `arguments`-shaped. */
function fakeWindow(): unknown[] {
  const layer: unknown[] = [];
  (globalThis as { window?: unknown }).window = { dataLayer: layer, location: { href: "https://www.modelcharter.com/attest/x" } };
  return layer;
}
const command = (entry: unknown) => Array.from(entry as ArrayLike<unknown>);

// -- registered names ----------------------------------------------------------------
const added = [
  analyticsEvents.attestationOpened, analyticsEvents.attestationOpenFailed,
  analyticsEvents.attestationSigned, analyticsEvents.attestationSubmitFailed,
  analyticsEvents.riskAssessmentViewed, analyticsEvents.riskAssessmentExported,
  analyticsEvents.riskAssessmentExportFailed, analyticsEvents.riskAssessmentFailed,
];
eq(added, [
  "attestation_opened", "attestation_open_failed", "attestation_signed", "attestation_submit_failed",
  "risk_assessment_viewed", "risk_assessment_exported", "risk_assessment_export_failed", "risk_assessment_failed",
], "the eight staff and risk events have their work-list names");
const allNames = Object.values(analyticsEvents);
eq(new Set(allNames).size, allNames.length, "no two catalogue entries share an event name");
for (const name of allNames) ok(/^[a-z][a-z0-9_]{0,39}$/.test(name), `event name "${name}" is snake_case and at most 40 characters`);

// -- reason codes are sanitised ------------------------------------------------------
eq(failureReason("not_recorded"), "not_recorded", "a short reason code passes through");
eq(failureReason("Bad Reason With Spaces"), "unknown", "a reason with spaces is replaced, not sent");
eq(failureReason("someone@example.com"), "unknown", "an email given as a reason is never sent");

// -- attestation sign-off: reportAction outcomes --------------------------------------
{
  const layer = fakeWindow();
  const events = { ok: analyticsEvents.attestationSigned, failed: analyticsEvents.attestationSubmitFailed };
  const r = await reportAction(async () => ({ ok: true }), events);
  eq(r, { ok: true }, "a recorded acknowledgement returns ok");
  eq(command(layer[0]), ["event", "attestation_signed", {}], "a recorded acknowledgement sends attestation_signed with no params");
}
{
  const layer = fakeWindow();
  const events = { ok: analyticsEvents.attestationSigned, failed: analyticsEvents.attestationSubmitFailed };
  const r = await reportAction(async () => ({ ok: false, reason: "not_recorded" }), events);
  eq(r, { ok: false, reason: "not_recorded" }, "a refused acknowledgement returns its reason");
  eq(command(layer[0]), ["event", "attestation_submit_failed", { reason: "not_recorded" }],
    "a refused acknowledgement sends attestation_submit_failed with its reason code");
}
{
  const layer = fakeWindow();
  const captured: Array<{ failedEvent: string; message: string }> = [];
  const events = { ok: analyticsEvents.attestationSigned, failed: analyticsEvents.attestationSubmitFailed };
  const r = await reportAction(
    async () => { throw new Error("network down while signing"); },
    events,
    undefined,
    (error, failedEvent) => { captured.push({ failedEvent, message: (error as Error).message }); },
  );
  eq(r, { ok: false, reason: "request_failed" }, "a thrown sign-off is a request_failed result");
  eq(captured, [{ failedEvent: "attestation_submit_failed", message: "network down while signing" }],
    "a thrown sign-off is captured with the failed event name and the error, not the form content");
  eq(command(layer[0]), ["event", "attestation_submit_failed", { reason: "request_failed" }],
    "a thrown sign-off also sends attestation_submit_failed with request_failed");
}

// -- risk assessment: direct sends --------------------------------------------------
{
  const layer = fakeWindow();
  ok(trackEvent(analyticsEvents.riskAssessmentExported, { format: "csv" }), "risk export success is recorded when measurement is on");
  eq(command(layer[0]), ["event", "risk_assessment_exported", { format: "csv" }], "a risk export sends risk_assessment_exported with only its format");
}
{
  const layer = fakeWindow();
  trackFailure(analyticsEvents.riskAssessmentExportFailed, "export_failed", { format: "csv" });
  eq(command(layer[0]), ["event", "risk_assessment_export_failed", { format: "csv", reason: "export_failed" }],
    "a failed risk export sends risk_assessment_export_failed with a reason code");
}

// -- error boundary: capture and GA failure event -------------------------------------
{
  const layer = fakeWindow();
  const boundary = new JourneyErrorBoundary({ failedEvent: analyticsEvents.riskAssessmentFailed, children: null });
  eq(JourneyErrorBoundary.getDerivedStateFromError(), { failed: true },
    "the boundary switches to its fallback on a render error");
  boundary.componentDidCatch(new Error("render broke"));
  eq(command(layer[0]), ["event", "risk_assessment_failed", { reason: "render_error" }],
    "a caught render error sends the step's failed event with reason render_error");
}
{
  const boundary = new JourneyErrorBoundary({ failedEvent: analyticsEvents.attestationSubmitFailed, children: "child" });
  eq(boundary.render(), "child", "a healthy boundary renders its children unchanged");
  boundary.state = { failed: true };
  const fallback = boundary.render() as { props: { role?: string; children?: unknown } };
  eq(fallback.props.role, "alert", "a failed boundary shows an alert the user can see");
}

// -- wiring: each page and component carries its event -------------------------------
const attestPage = read("../app/attest/[token]/page.tsx");
const attestAction = read("../app/attest/[token]/actions.ts");
const attestForm = read("../components/AttestForm.tsx");
const riskComponent = read("../components/RiskAssessment.tsx");
const riskPage = read("../app/ai-vendor-risk-assessment/page.tsx");
const boundarySource = read("../components/JourneyErrorBoundary.tsx");
const markSource = read("../components/JourneyMark.tsx");

ok(/<JourneyMark event=\{analyticsEvents\.attestationOpened\} \/>/.test(attestPage), "a valid sign-off link sends attestation_opened");
ok(/reason="not_found"/.test(attestPage) && /attestationOpenFailed/.test(attestPage), "an unknown link sends attestation_open_failed (not_found)");
ok(/reason="not_configured"/.test(attestPage), "an unconfigured sign-off page sends attestation_open_failed (not_configured)");
ok(/<JourneyErrorBoundary failedEvent=\{analyticsEvents\.attestationSubmitFailed\}>/.test(attestPage) && /<AttestForm /.test(attestPage),
  "the sign-off form sits behind an error boundary that reports attestation_submit_failed");
ok(/reportAction\(/.test(attestForm) && /analyticsEvents\.attestationSigned/.test(attestForm) && /analyticsEvents\.attestationSubmitFailed/.test(attestForm),
  "the sign-off form sends attestation_signed or attestation_submit_failed through reportAction");
ok(!/(name|email):\s*(name|email|fd)/.test(attestForm), "the sign-off form never passes the name or email into an event");
ok(/action: \(fd: FormData\) => Promise<ActionResult>/.test(attestForm), "AttestForm takes the server action as a typed result-returning action");
ok(/Promise<ActionResult>/.test(attestAction) && /reason: "not_recorded"/.test(attestAction) && /reason: "request_failed"/.test(attestAction),
  "actionSign returns a reason code for a refused or thrown sign-off");
ok(/captureServerError\(error, \{ scope: "attestation_sign" \}\)/.test(attestAction), "a thrown sign-off is reported to Sentry on the server");

ok(/trackEvent\(analyticsEvents\.riskAssessmentExported/.test(riskComponent), "a successful CSV export sends risk_assessment_exported");
ok(/captureJourneyFailure\(error, analyticsEvents\.riskAssessmentExportFailed\)/.test(riskComponent)
  && /trackFailure\(analyticsEvents\.riskAssessmentExportFailed, "export_failed"/.test(riskComponent),
  "a failed CSV export is captured to Sentry and sends risk_assessment_export_failed");
ok(/<JourneyMark event=\{analyticsEvents\.riskAssessmentViewed\} \/>/.test(riskComponent), "the risk assessment sends risk_assessment_viewed when it mounts");
ok(/<JourneyErrorBoundary failedEvent=\{analyticsEvents\.riskAssessmentFailed\}>/.test(riskPage) && /<RiskAssessment tools=\{TOOLS\} \/>/.test(riskPage),
  "the risk assessment page wraps the tool in an error boundary that reports risk_assessment_failed");

ok(/captureJourneyFailure\(error, this\.props\.failedEvent\)/.test(boundarySource) && /trackFailure\(this\.props\.failedEvent, "render_error"\)/.test(boundarySource),
  "the error boundary captures to Sentry and sends the failed event with render_error");
ok(/if \(reason\) trackFailure\(event, reason\);/.test(markSource) && /else trackEvent\(event\);/.test(markSource),
  "JourneyMark sends the failure with its reason, or the success event when no reason is given");

// -- the attestation token is a bearer credential in the path: never reported --------
const { stripQuery, scrubString } = await import("../lib/scrub.ts");
const ATTEST_TOKEN = "c0ffee-attest-token-9f8e7d";
eq(stripQuery(`https://www.modelcharter.com/attest/${ATTEST_TOKEN}?utm=x`), "https://www.modelcharter.com/attest/[redacted]",
  "a sign-off link's token is cut from a reported URL");
ok(!scrubString(`POST /attest/${ATTEST_TOKEN} failed`).includes(ATTEST_TOKEN), "the sign-off token is redacted from reported free text");
eq(stripQuery("https://www.modelcharter.com/tools/asana-ai?x=1"), "https://www.modelcharter.com/tools/asana-ai", "other paths keep their route");

done("journey-steps");
