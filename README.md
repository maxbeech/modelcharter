# ModelCharter

## Observability

Sentry records production errors, logs, request failures and optional user feedback when `SENTRY_DSN` and `NEXT_PUBLIC_SENTRY_DSN` are configured. Known non-actionable noise (unknown Server Action requests from scanners or stale tabs) is filtered in `lib/sentry-filters.ts`. Every event, log and breadcrumb passes through `lib/scrub.ts` first (fail-closed), server code reports failures with `captureServerError` in `lib/observability.ts`, and the "Send feedback" button (`components/FeedbackButton.tsx`) files User Feedback into the same project.

The Sentry scrubber (`lib/scrub.ts`) redacts secrets of any length, backs up to a clean boundary when it truncates, and fails closed; its regression tests are in `test/scrub-hardening.test.mts`.

**Charter your AI at work.** AI governance for small healthcare practices (and
other teams without a compliance department): write an AI policy that protects
patient data, see which AI tools will sign a BAA, and track that staff have read
the rules.

- **Free, no signup:** [AI Usage Policy Generator](/ai-usage-policy-generator) ·
  [AI Tool Risk Directory](/tools) (60+ tools rated from their own policies) ·
  [AI vendor risk assessment](/ai-vendor-risk-assessment) ·
  [compliance hubs](/compliance) (HIPAA / GDPR / SOC 2 / ISO 27001 / no-training) ·
  per-tool answer pages ("Is X HIPAA compliant?"), comparisons, a glossary ·
  framework guides (EU AI Act, NIST AI RMF, ISO 42001, SOC 2) · blog.
- **Free with an account:** tool register with a BAA column, saved policy
  versions (the healthcare preset at `/ai-usage-policy-generator?preset=healthcare`),
  and change alerts when we update a watched tool's facts.
- **Paid, one-off ($99): the [HIPAA AI Kit](/hipaa-ai-kit).** Staff sign-off
  links with a dated record, and a printable evidence pack
  (`/dashboard/evidence`): policy, tool decisions with BAA status, sign-offs.
  Team/Business subscriptions are legacy and only honoured, not sold.
  Why: see [docs/monetisation_plan.md](docs/monetisation_plan.md).

## Analytics

GA4 through `lib/openhelm-analytics.tsx` (a copy of the shared `openhelm-analytics` service; unset
`NEXT_PUBLIC_GA_MEASUREMENT_ID` means no script and no events). Journey events, failure reasons and
the `oh_user_ref` / `oh_plan` / `oh_is_test` user properties are defined in `lib/analytics-events.ts`
and `lib/analytics-identity.ts`. User properties are sent only after the `oh_analytics_consent=granted`
cookie is set (`lib/analytics-consent.ts`); no consent control ships yet, so none are sent until one does.
Generator funnel events are `generator_cta_click` (param `entry`: `home_hero`, `home_final` or `tool_page`), `generator_form_start` and `policy_preview_shown` (param `surface`), sent from `components/GeneratorLink.tsx` and `components/PolicyGenerator.tsx`.
`oh_is_test` comes only from Supabase `app_metadata.is_test`. A thrown journey action, including a sign-in or sign-up request (`guardJourneyRequest`), is captured to Sentry. To check a change, open GA DebugView on a build with the id set and walk
sign up, triage a tool, save a policy, create an attestation link and upgrade; each step should show
its event and no `*_failed` sibling. Staff sign-off (`attestation_opened`, `attestation_signed`) and the
risk assessment (`risk_assessment_viewed`, `risk_assessment_exported`) send their events too; the
sign-off form and risk tool sit behind `components/JourneyErrorBoundary.tsx`, so a render failure is
captured to Sentry and counted as its `*_failed` event.

## Stack

Next.js 16 (App Router, TS) + Tailwind 4 on Helm7. The public site is fully
static/ISR (no backend). The account layer runs on **Supabase** (Postgres + Auth
+ Row Level Security) with email+password auth via `@supabase/ssr`, and **Stripe**
for billing. A daily Helm7 **cron** (`/api/cron/sync-alerts`) snapshots the tool
facts and raises change alerts. See [SETUP.md](./SETUP.md).

Sign-up confirmation emails link to `/auth/confirm` (`lib/auth-confirm.ts`), which
exchanges the code for a session. That URL must be in Supabase Auth's Redirect URLs.
`proxy.ts` forwards a `?code=` that lands on the homepage instead.

Stripe remains the billing source of truth: the signed-in Checkout return verifies
the completed, funded session and repairs the organisation entitlement if a
webhook was delayed. Webhook failures return 5xx so Stripe can retry them.

Risk scoring (`lib/risk.ts`) is a transparent weighted average over only the
signals we could verify, rescaled to 0-100, with the unknowns reported as
coverage so a thinly-evidenced tool can never earn the best band.

Design uses a warm-paper palette with a deep pine brand and a traffic-signal
motif (stop / caution / go) that maps to the risk bands, with a Fraunces display
serif over Inter. Shared primitives live in `components/ui.tsx`,
`components/page.tsx` and `components/brand.tsx`; the interactive marketing
illustrations are in `components/console.tsx`, `components/mockups.tsx` and
`components/marketing.tsx`.

## Vendor files and agreement reviews

`lib/review/` reads an agreement (PDF via `unpdf`, or pasted text), asks the model
for a structured review (`lib/review/schema.ts`), verifies every quote against the
text (`verify.ts`) and computes deadlines in code (`deadlines.ts`). Checklists in
`checklists.ts` are the single source for the prompt, the report UI and the guide
pages. The model client is `lib/ai/llm.ts`: the Claude API when `ANTHROPIC_API_KEY`
is set, otherwise `OPENROUTER_API_KEY`; force one with `MODELCHARTER_AI_PROVIDER`.
Limits live in `LIMITS` (`lib/site.ts`). The daily cron `/api/cron/vendor-reminders`
emails reminders through ThreadCamp when `THREADCAMP_API_KEY` and
`THREADCAMP_FROM_EMAIL` are set. Plan: `docs/vendor_file_plan.md`.

## Data

The AI Tool Risk Directory is `data/ai-tools.json`, with facts compiled from each
vendor's official privacy policy, DPA and trust centre, with source links and a
confidence flag. Unverifiable facts are marked `null` / "Unverified" rather than
guessed. Risk scoring is transparent and deterministic (`lib/risk.ts`).

## Search visibility

Internal links come from `lib/related.ts`: guides sit in topic clusters and
`components/RelatedLinks.tsx` renders them on guides, tool, answer, compare, hub,
glossary and framework pages. Adding a guide means adding its slug to a cluster
(`test/related-links.test.mts` fails otherwise). Page titles and snippets can be
a list of candidates in `pageMeta`; the first that fits 60 and 160 characters is
used, and `lib/seo-overrides.ts` holds per-guide search titles.

`lib/site.ts` is the canonical source for the public origin. The sitemap, robots
file, metadata and structured data all use `https://www.modelcharter.com`; Helm7
permanently redirects the apex host to it. Tool profiles and their focused
compliance answers are statically generated and revalidated weekly. Each answer
shows the vendor-backed evidence used for the decision, with unknowns labelled
unverified rather than filled with assumptions.

## Develop

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # unit tests (policy, risk, tools, seo, site, registry, analytics, kit, no-em-dash, ...; rls skips without RLS_TEST_PG)
npm run build    # production build
```

_Guidance only, not legal advice. Verify vendor facts against their official
sources before relying on them._

## Editorial publishing

Blog posts are maintained in `lib/posts.ts`, the single registry that supplies
the blog index, static article routes and sitemap. The October 2026 campaign is
explicitly identified there and covered by `test/blog-publication.test.mts` so
publication dates, category mix, word count, metadata, FAQs, structured content
and credited featured images cannot silently regress.

## Browser analytics

GA4 is configured with `NEXT_PUBLIC_GA_MEASUREMENT_ID`. The reviewed value action is `policy_exported` (Export a policy). Portfolio returns use `active-return-v1`: a visible visit followed by a trusted interaction in a new session, at least three hours later and within seven days. Thirty idle minutes separate sessions; timers and passive tabs do not count. These are consented browser cohorts, not cross-device or native-app retention. Only complete seven-day cohorts can be compared.

The generated return modules come from OpenHelm/shared/src through Products/_services/openhelm-analytics. Keep existing consent gates, exclude explicit test identities (`oh_is_test`), and run the return contract tests alongside the full test suite before release. Register the `oh_cohort_date` and `oh_return_contract` event dimensions in the selected GA property.

Generated Node analytics tests assert the empty error count without narrowing the mutable collection to `never[]`; storage-error checks remain unchanged.

The complete test command also runs the existing Vitest billing ownership guards; Vitest is an explicit development dependency. Node `.mts` suites retain their own runner.

2026-11-06: The shared GA bootstrap disables implicit page views before startup, so the explicit route tracker owns the initial and subsequent SPA page views. Product value and active-return events remain enabled.

Page-view deduplication uses the actual browser URL at emission, preventing a stale React snapshot from double-counting URL hydration. The four-case Node check runs as `pageview-startup.check.mjs`, independently of Vitest discovery.
