# Changelog

## 2026-12-26: staff sign-off and risk assessment journey events

Why: the "User journeys" table listed eight staff and risk steps that the code never sent to GA. Those funnels showed no measurement, and a stalled sign-off looked the same as a visitor who left.

- **Staff sign-off.** `attestation_opened` when a valid link is opened; `attestation_open_failed` with `not_configured` or `not_found`; `attestation_signed` when the acknowledgement is recorded; `attestation_submit_failed` with a reason code otherwise. The sign-off form is now `components/AttestForm.tsx`, a client component that submits through `reportAction`, and `actionSign` returns a result instead of nothing. The markup is unchanged. Submitting the form now needs JavaScript (the old form posted straight to the server action).
- **Risk assessment.** `risk_assessment_viewed` when the tool mounts; `risk_assessment_exported` (`format: csv`) on a successful CSV download; `risk_assessment_export_failed` (`export_failed`) when the export throws.
- **Error boundaries.** `components/JourneyErrorBoundary.tsx` wraps the sign-off form and the risk tool. A render error is captured to Sentry, tagged with the failed event name, and sends that step's `*_failed` event with reason `render_error`. The user sees a reload prompt instead of a blank section.
- **Shared helpers.** `components/JourneyMark.tsx` sends one event from a server page on mount (success, or failure with a reason).
- **Privacy.** No name, email, token or free text is sent. The sign-off stays keyed by the unguessable link token, so no user ref is involved.
- **Not changed.** No consent control ships, so the user properties (`oh_user_ref`, `oh_plan`, `oh_is_test`) are still not sent to GA. Events without user properties keep their existing behaviour.
- **Tests.** `test/journey-steps.test.mts` (in `npm test`) checks the names, the `reportAction` outcomes for sign-off, the risk export events, the error boundary's capture and event, and the wiring of each page and component.

## 2026-12-22: ISO 27001 guide

Why: the blog post "ISO 27001 and AI Tools: What the Certificate Covers and What It Does Not" was committed to `main`, but Helm7 deploys production from `master`, so it was never published.

- New guide `iso-27001-ai-tools` in `lib/posts.ts`, listed in the regulation related-links cluster (`lib/related.ts`).
- Search title override in `lib/seo-overrides.ts` (the on-page title is over the 60-character budget).
- **Tests.** `npm test` passes, including `related-links` (cluster membership, related guides, title budget).

## 2026-12-17: generator funnel events

Why: the free generator had no record of where visitors came from or how far they got, so the drop from visit to generator could not be split by entry point.

- **`generator_cta_click`** with `entry`: `home_hero` (homepage hero), `home_final` (final homepage CTA) or `tool_page` (tool-page "Generate a policy" link). Sent by `components/GeneratorLink.tsx`, a client island that keeps each link's href and classes.
- **`generator_form_start`** with `surface`: first form interaction on the generator in a page view.
- **`policy_preview_shown`** with `surface`: the live preview rendered.
- `surface` is `public` or `dashboard`. The `entry` and `surface` event dimensions are registered on GA4 so they can be reported.
- No copy or layout changed. No free text, email or id is sent.
- **Tests.** `test/generator-funnel.test.mts` (in `npm test`) checks the names, the entry guard, the queued dataLayer event, and each CTA's entry code.

## 2026-12-16: refresh of three low-ranking tool pages

Why: the weekly content pass scored three tool pages as REFRESH (positions 9 to 24 with impressions in the 90-day window). Each was re-checked against the vendor's own page before any change.

- **Perplexity** (`/tools/perplexity/gdpr`, `data/ai-tools.json`). Adds the DPA link (`perplexity.ai/hub/legal/dpa`), which the vendor's security page names and the profile lacked. Zero Data Retention is now stated as limited to eligible customers under a written agreement, not as a fact for Sonar API or Enterprise Pro. The security page does not cover those products, so the Sonar retention claim is removed.
- **Gemini Code Assist** (`/tools/gemini-code-assist/training`). Retention now notes that Standard and Enterprise prompts are stored only if an admin configures storage to a Cloud Logging bucket, as the vendor's security page says.
- **Notion AI** (`/tools/notion-ai`). Re-checked and unchanged: the vendor's security page matches the stored facts, so no edit was made.
- **Tests.** `npm test`, `npm run lint` and `npm run build` pass.

## 2026-12-11: internal links, search titles and keyword corrections

Why: almost all impressions are on the directory pages (tool profiles, the five answers per tool, compare pairs, hubs, glossary) and they linked to two fixed guides, while 38 of the 64 guides had no category and so showed the same three "related" posts. Search Console (90 days) also shows many answer pages at positions 5 to 9 with about 1,000 impressions and almost no clicks, so the title is the lever there.

- **Related links** (`lib/related.ts`, `components/RelatedLinks.tsx`). Guides sit in six topic clusters (governance, policy, risk, regulation, privacy, work tools), each naming the directory pages that belong beside it. Guides that earn impressions but rank past page one are listed first. Every page type now links to relevant guides: guides link to six neighbours plus tools, hubs and frameworks; tool, answer, compare, hub, glossary and framework pages link to the guides on their topic. Replaces the two hard-coded guide links on tool pages and the `RELATED_GUIDES` map on framework pages.
- **Title and snippet fitting** (`lib/seo.ts`). `pageMeta` takes one string or a list of candidates, most specific first; the first that fits 60 characters (or 160 for the snippet) wins, and the brand is dropped before a title would be cut. 38 of 60 tool profile titles, 52 of 64 guide titles and every compare title were over 60 with the brand.
- **Answer-page titles** (`lib/registry-questions.ts`). Each question has a `titles` list that names what the page shows ("DPA status", "report and certification", "BAA status and plans", "certificate status", "opt-out and tiers"). The H1 is unchanged. Snippets now add "Sourced from the vendor's own policies" where there is room.
- **Guide overrides** (`lib/seo-overrides.ts`). Five guides retitled toward the phrase people search: AI risk management software, "Is Microsoft Copilot safe?", ChatGPT for work, AI usage policy, and the GitHub Copilot Trust Center title (was 64 characters). On-page headlines are unchanged.
- **Plan** (`docs/seo_geo_content_plan.md`, section 6). US volumes checked 11 Dec 2026; adds ISO 27001 (18,100), corrects over- and under-weighted terms.
- **Proposals, not applied** (`docs/link-keyword-sweep-2026-12-11.md`). Nothing was noindexed, redirected or deleted.
- **Tests.** `test/related-links.test.mts` (887 assertions, in `npm test`): every slug is a real guide, every guide is in a cluster, links to at least three guides and is itself linked from another guide, every hub, term, framework and tool gets guides, title candidates fit, overrides fit and contain no em dash.

## 2026-12-16: reminder emails through ThreadCamp

- Vendor reminder emails now send through ThreadCamp from `hello@mail.modelcharter.com` (shared client `lib/threadcamp-mail.ts`, replacing the OpenHelm Mail copy). `THREADCAMP_API_KEY` and `THREADCAMP_FROM_EMAIL` are set on Helm7. A message ThreadCamp holds for approval or drops on a test key is not marked as emailed and is retried the next day.

## 2026-12-10: vendor files, the agreement checker and Pro

Why: almost nobody converted from the HIPAA kit, and the traffic that arrives is checking a vendor's terms. Vendor files turn that check into an ongoing job. The plan and reasoning are in `docs/vendor_file_plan.md`.

- **Agreement review engine** (`lib/review/`). Reads a PDF or pasted text, asks the model for a structured review, checks every quote against the document and marks any it cannot find, and works out renewal and notice dates in code. Checklists for BAAs (45 CFR 164.504(e)), DPAs (GDPR Article 28) and commercial terms live in one file that drives the prompt, the report and the guides.
- **Model provider** (`lib/ai/llm.ts`). The Claude API when `ANTHROPIC_API_KEY` is set, otherwise OpenRouter. Chosen by configuration, never as a runtime fallback. A failed review refunds the allowance.
- **Public pages.** `/agreement-checker` (free, 3 a day per visitor), `/business-associate-agreement` and `/data-processing-agreement` guides with the checker built in, and `/vendor-files`, which shows a real review of Dropbox's published DPA. All revalidate weekly and are in the sitemap and `llms.txt`. The homepage, footer and pricing page link to them.
- **Vendor workspace.** `/dashboard/vendors` lists vendors with a "Coming up" timeline. Each vendor page holds its documents, the review, editable dates and the original file. The dashboard shows the next 60 days.
- **Reminders.** New Helm7 cron `vendor-reminders` calls `/api/cron/vendor-reminders` daily. Emails go through ThreadCamp (see 2026-12-16); until it is configured the cron records reminders and says mail is off.
- **Pro plan.** $39 a month for unlimited vendors and up to 200 reviews a month, with the kit's features included. Live Stripe price set on Helm7; the billing page shows Pro and the kit.
- **Database.** Migration `20261210120000_vendor_files.sql` (applied): `vendors`, `vendor_documents`, `vendor_reminders`, `review_requests`, the private `vendor-docs` bucket. Members cannot insert vendors or documents directly or rewrite a review, so plan limits hold.
- **Tests.** `test/review.test.mts` (dates, quote checking, output validation, reminders, formatting), `test/llm.test.mts` (provider choice, error mapping, PDF input) and `test/sql/vendor-files.test.sql` (RLS), all in `npm test`.

## 2026-12-10

- Sentry logs quota: the console integration now forwards only `warn` and `error` to Sentry logs. `log` and `info` lines stay in the host logs. The previous setting sent every console line, which used up the shared monthly logs allowance.

## 2026-12-07: confirmation links opened in another browser lead to log in

Why: Sentry MODELCHARTER_WEB-8 (`AuthPKCECodeVerifierMissingError` on `GET /auth/confirm`). A PKCE confirmation code can only become a session in the browser that signed up. Supabase has already verified the email by the time it hands out that code, so the account is confirmed even when the exchange fails. The route now sends those cases (missing verifier, bad verifier, used or expired code) to `/login?confirm=signin`, which says the email is confirmed and asks the person to log in, and no longer reports them to Sentry. Unknown failures are still reported.

## 2026-11-19: sign-up shows a readable message when the auth provider fails

Why: the journey E2E run for "Visit to paying customer" failed at "Account created". The sign-up form showed a red `{}` instead of a message. Sentry MODELCHARTER_WEB-6 (`AuthRetryableFetchError: {}`, status 500, `POST /signup`) shows Supabase answered the sign-up with a server error whose body was empty, and the client reported the literal text `{}`, which `lib/auth.ts` passed straight to the form.

- **Readable message.** New `lib/auth-errors.ts`: a provider 5xx, or an empty or serialized-object message, becomes "We couldn't create your account just now. Please try again in a moment." A readable 4xx message (for example a weak password) still passes through unchanged.
- **Still reported.** The full provider error is still captured to Sentry by `captureServerError` in `lib/auth.ts`, so the upstream failure stays visible.
- **Tests.** `test/auth-errors.test.mts` (13 assertions, also run by `npm test`) covers the `{}`, empty, 5xx and readable cases and checks that `signup` no longer forwards the raw message.
- **Not changed.** The upstream 500 itself. Supabase Auth sends confirmation mail through Resend SMTP; if the mail send is what fails, that is a configuration issue outside this repository.

## 2026-11-17: Grammarly GDPR answer refresh

Why: the weekly content lifecycle pass flagged `/tools/grammarly/gdpr` (56 impressions, position 9.4) for a substantive refresh.

- **EU residency answered from the vendor's own page.** Grammarly's privacy FAQ says customer data is hosted in AWS data centers in the US East region. `data/ai-tools.json` changes `data_region_eu` from unverified to `no`, so the GDPR page reads "Not offered" rather than "Not verified".
- **Transfer mechanism sourced.** The Data Privacy Framework support article (EU-U.S., UK Extension and Swiss-U.S.) and the controller-to-processor Standard Contractual Clauses PDF are added as sources.
- **Not changed: the DPA claim.** `gdpr_dpa` stays `yes`. The public site publishes SCCs but not the DPA text, so the "publishes a DPA" wording still needs confirming with Grammarly sales.

## 2026-11-13: signup confirmation and HIPAA AI Kit go-live

- **Confirmation link.** New `/auth/confirm` route exchanges the emailed code for a session and sends the user to the dashboard. `signUp` points at it, and `proxy.ts` forwards a stray `?code=` from the homepage. A failed or expired link lands on `/login?confirm=failed` with a plain explanation.
- **Redirects.** Behind the Helm7 proxy the route and the homepage fallback redirected to the internal host (`0.0.0.0:3000`). They now use the canonical site origin (`publicOrigin`), never forwarded headers.
- **Login.** An unconfirmed account now sees "Confirm your email first" instead of "not recognised".
- **Kit billing live.** Production Stripe price, webhook endpoint and Helm7 env are set (see `docs/monetisation_plan.md`). Real signup baseline recorded as zero.

## 2026-11-06: active return measurement

- Record first measured visits and intentional returns using the shared three-hour, seven-day browser contract.
- Preserve the product analytics boundary and add regression tests for passive tabs, continuous sessions, consent and storage errors.

## 2026-11-04: Airtable AI tool profile refresh

Why: the weekly content lifecycle pass flagged `/tools/airtable-ai` (74 impressions, position 9.5) for a substantive refresh.

- **Re-verified against Airtable's own pages.** The AI terms (last updated 23 July 2026) confirm no training on inputs and the tier-based retention already recorded. The trust page confirms SOC 2 Type 2, ISO 27001, EU residency and SAML SSO. The subprocessor list names the AI model providers (AWS, Anthropic, Google, IBM, OpenAI) and places the BAA footnote on Enterprise Scale.
- **Retention.** `data/ai-tools.json` adds that content confirmed as prohibited may be kept longer for legal reporting, which the terms state.
- **Sources.** The AI terms and subprocessor source claims now say what they support.
- **Dataset date unchanged.** The file-level `generated` date is shared by every tool, so it is not bumped for this one-tool refresh.

## 2026-11-01: Journey instrumentation hardening

Why: the user-journey review found steps where a failure left a visitor stalled with no journey event or Sentry issue: a sign-in or sign-up request that threw, a policy download that failed, and a Checkout return that could not be confirmed.

- **Sign-in and sign-up.** `components/AuthForm.tsx` runs the action through `guardJourneyRequest` (`lib/analytics-events.ts`). A thrown request shows an inline error, sends `login_failed` or `sign_up_failed` with `request_failed`, and is captured to Sentry.
- **Policy download.** `components/PolicyGenerator.tsx` sends `policy_export_failed` (`download_failed`) and captures to Sentry when the download throws.
- **Server-side warnings.** Dashboard actions with no workspace, a Checkout return the server cannot confirm, and auth that is not configured are now Sentry warnings (`lib/observability.ts` `captureServerMessage`).
- **Test.** `test/analytics.test.mts` covers the guarded request (thrown, returned and handled results) and the warning output when no DSN is set.

## 2026-10-26: On-page SEO fixes

Why: the on-page content audit found `responsible-use-of-ai` as the only blog post without a featured image.

- **Featured image.** `lib/posts.ts` gives `responsible-use-of-ai` an entry in `POST_IMAGES`, reusing the Unsplash checklist photo already credited for `responsible-ai-practices-checklist`. All 62 posts now have an image.

## 2026-10-21: No-training hub refresh

Why: the weekly content pass flagged `/compliance/no-training` (309 impressions, position 19.6) for a substantive refresh. Its copy was a generic one-liner and did not say that training defaults often differ by plan.

- **Blurb rewritten.** `lib/registry-frameworks.ts` states that a tool is listed only where its own terms say it does not train on personal data by default, and points the reader at the plan their team will use. The list itself is unchanged: it is still computed from `trains_on_personal_data === "no"` in `data/ai-tools.json`.
- **Search description.** The no-training hub now has its own `metaDescription` instead of falling back to the blurb.
- **Test.** `test/registry.test.mts` asserts the plan caveat and the description length.

## 2026-10-20: On-page SEO fixes

Why: the on-page content audit found pages with no explicit title or meta description.

- **Home page title.** `app/page.tsx` exports its own metadata (title and description) through `pageMeta` instead of relying on the root layout.
- **Meta descriptions.** `/login`, `/signup` and `/attest/[token]` have a description. All three stay `noindex`.
## 2026-10-20: HIPAA content for the practices the kit is for

- **HIPAA hub rebuilt.** `/compliance/hipaa` is now the "HIPAA-compliant AI tools" page. Its table, built from `data/ai-tools.json` by `lib/hipaa-directory.ts`, shows for every tool whether it has a BAA, which plan carries it, which plans don't, the vendor source and the date checked. It has FAQ structured data and links to the kit and the healthcare preset.
- **Top tool answers strengthened.** The HIPAA answer pages for ChatGPT, Claude, Copilot, Gemini, Otter, Grammarly and Notion AI lead with a direct answer, then the plan that carries the BAA, the source and date, and safer alternatives.
- **BAA facts rechecked** on 2026-10-20 against each vendor's own pages, stored as `hipaa_baa_plans` / `_excludes` / `_note` / `_source` / `_verified`. Notion AI moved from "yes" to Unverified: Notion's HIPAA page doesn't say Notion AI is covered.
- **New post:** "Does OpenAI sign a BAA? ChatGPT and HIPAA".
- **One source for BAA wording.** The kit, the register and the evidence pack now use the checked plan-specific fact when there is one. The kit page reuses the hub's featured-tools list.
- `SITE.updated` bumped to 2026-10-20 for the content push.

## 2026-10-20: HIPAA AI Kit, healthcare repositioning and billing lock

Why: about 270 visitors and 57 Google clicks in 90 days, a $49/mo subscription aimed at a generic audience, and healthcare questions ("is ChatGPT HIPAA compliant", "hipaa compliant ai") far out-searching "AI policy". Full reasoning in `docs/monetisation_plan.md`.

- **Security: billing columns locked.** `orgs_update` let any member write `orgs.plan` with the anon key, so anyone could unlock paid features for free. Migration `20261020120000_lock_billing_columns.sql` limits members to renaming the org (column grants), stops users joining orgs they didn't create, lets a creator see their own new org (fixes the `ensureOrg` fallback), and only lets paid orgs insert sign-off links. `test/rls.test.mts` applies every migration to a throwaway Postgres and proves the hole is closed (it fails without the migration).
- **One product: the HIPAA AI Kit, $99 once.** `KIT` in `lib/site.ts` is the single source for its name, price and features. Checkout runs in `mode: "payment"`. Kit sessions are matched to this product by line-item price id (`lib/billing/kit.ts`), never by metadata, because the generated gate only reads subscription prices. Team and Business are legacy: still honoured, no longer sold.
- **Refunds and disputes revoke the kit.** `charge.refunded` (full refund) and `charge.dispute.created` set a kit org back to Free, after the same line-item price check. The Checkout return refuses to re-grant a reversed payment.
- **Honest pricing.** Removed features that were never built from the plan copy: PDF report, SSO, audit log, control mapping, member caps and priority support. A test fails if any of them come back.
- **Buy intent survives signup.** `/signup?plan=hipaa_kit` and `/login?plan=` now continue to Checkout (`/dashboard?buy=` sends `begin_checkout`, then hands off). Before this the chosen plan was dropped.
- **Server-side gate.** `actionCreateAttestation` checks the plan instead of relying on the hidden button.
- **Evidence pack** (`/dashboard/evidence`): a printable record of the policy (rendered, not raw Markdown), every tool decision with its BAA status, sign-offs signed and pending, and a warning for allowed tools with no confirmed BAA. Built by the pure `lib/evidence.ts`.
- **BAA everywhere.**
  - `lib/hipaa.ts` turns the directory's `hipaa_baa` fact into a chip and a sentence. Unknown stays "BAA unverified".
  - The chip shows in the tool register and on the kit page.
  - A tool you allow that has no confirmed BAA is flagged "No PHI in this tool".
- **Healthcare policy preset** (`?preset=healthcare`).
  - The preset sets strict mode, HIPAA, and "Practice Manager (HIPAA Privacy Officer)" as the policy owner.
  - It adds a dedicated "Patient information (PHI)" section covering minimum necessary, de-identification, BAA-only tools, human review, scribe consent and incident reporting.
  - Approved tools are worded by their BAA status.
  - Data rules defer to the PHI section, and the copy talks about the practice and patients.
- **Dashboard.**
  - The policy editor reopens the last saved answers and takes approved and prohibited tools from the register.
  - The org can be renamed ("Name on this record").
  - Sign-off links can carry the person's name, which is prefilled on the sign page.
  - Copy link falls back to a selectable URL when clipboard access is denied.
  - Four-step setup, an "Owned" state on billing, and `aria-pressed` on generator toggles.
- **Repositioning.** New `/hipaa-ai-kit` page (static, weekly ISR, Product + FAQ JSON-LD, in the sitemap and llms.txt). The homepage, pricing page, site description and terms now target small healthcare practices and describe one-time billing.
- **Lint.** Removed effect-driven state in the policy generator: the date comes from `useSyncExternalStore`, and the preset initialises state.

## 2026-10-19: Journey analytics identity, consent gate and failure capture

- **Test-user marker.** `oh_is_test: "true"` is sent only for accounts whose Supabase `app_metadata.is_test` is `true` (the marker OpenHelm's test accounts carry). `user_metadata` and email addresses are never read. Ordinary users carry no `oh_is_test` at all.
- **Consent gate.** `oh_user_ref`, `oh_plan` and `oh_is_test` are sent only when the first-party cookie `oh_analytics_consent=granted` is present (`lib/analytics-consent.ts`). ModelCharter has no consent control yet, so until one writes that cookie no user property is sent. Events are unchanged.
- **Anonymous plan.** The free policy generator sends `oh_plan: anonymous` only when there is no Supabase session cookie, so a signed-in visitor keeps their real plan.
- **Paid plan after payment.** The post-checkout identity takes its plan from the verified Checkout session's line item, not the stale org row.
- **Failure capture.** A journey action that throws is captured to Sentry, tagged with its `*_failed` event (`captureJourneyFailure`). Unexpected sign-up and login provider errors, attestation insert failures and Checkout start failures are captured server-side. Wrong passwords and known "already registered" responses stay out of Sentry.
- **Login reason.** A provider error other than invalid credentials now reports `auth_error` instead of `invalid_credentials`.
- **Shared client re-synced.** `lib/openhelm-analytics.tsx` and `lib/openhelm-analytics-mp.ts` now match the canonical `_services/openhelm-analytics` (plan-only identify, `oh_is_test`, Measurement Protocol user properties).
- **Tests.** `test/analytics.test.mts` pins the user-reference vector and covers the consent gate, the test-user marker (set for a test account, absent otherwise), anonymous identity and failure capture.

## 2026-10-19: llms.txt blog link

- **llms.txt articles.** `/llms.txt` now has an Articles section linking `/blog`, the site's long-form content, which assistants could not previously discover from the file. A regression assertion in the llms-txt test guards the link. Fixes the weakest GEO surface (llms.txt, partial 70).

## 2026-10-16: Content refresh from Search Console verdicts

- **AI attestation guide.** Corrected the EU AI Act Article 4 wording to the July 2026 Digital Omnibus amendment (Regulation (EU) 2026/1744). The duty still applies since 2 February 2025, but the "sufficient level of literacy for each person" guarantee was dropped. The block quote is now labelled as the original 2024 wording. Post date moved to 16 October 2026.
- **Asana AI record.** Training claim now cites Asana's product-specific terms, which say Asana and its AI partners may not train generative models on Customer Data. The "partners delete inputs and outputs after each query" retention claim was not supported by any source we could read, so it is now marked unverified. Confidence lowered to medium.
- **Figma AI record.** Added the effective date (15 August 2024) and the fact that Organization and Enterprise content training is locked off, with sources fetched on 16 October 2026.

## 2026-10-07: Search Console indexability remediation

- **Canonical origin.** Confirmed `https://www.modelcharter.com` as the single source for sitemap, robots, metadata, Open Graph and JSON-LD URLs. The Helm7/Caddy apex redirect remains a permanent redirect to that host, so duplicate host variants correctly stay out of Google's index.
- **Tool-question pages.** Expanded every generated tool-and-compliance answer with the underlying vendor-record facts, plain-language decision guidance, practical risks and up to three primary vendor sources. Unknown claims remain explicitly unverified.
- **Freshness and coverage.** Tool pages now use weekly ISR (`revalidate = 604800`); the sitemap content date is 7 October 2026 and regression tests protect the `www` origin, sitemap samples and evidence blocks.

## 2026-10-07: October blog publication campaign

- Refreshed the 15-post Academy, News and Reviews campaign to the 1-7 October publication window, added six semantic supporting keywords to every post and tightened three titles to the editorial length limit.
- Blog structured data now uses `BlogPosting` and carries the post author; the same content registry continues to drive routes, metadata, images and the sitemap with one-week ISR.
- Added a publication-contract test covering campaign membership, category mix, dates, metadata, 1,200-word depth, FAQs, tables, quotes and credited images.

## 2026-10-07: Sentry scrubber security pass

- **Long secrets.** JWTs, bearer tokens, vendor keys (`sk_`, `whsec_`, `hlm_sk_`, `sntrys_`) and `key=value` secrets of any length are now redacted whole. The old bounded patterns left the tail of anything longer than their limit.
- **Truncation.** The 10k cut backs up to the previous delimiter, so half a secret can never survive at the boundary.
- **Encodings, URLs and key names.** URL queries and fragments (OAuth and magic-link tokens), percent-encoded emails, `Bearer%20...`, `token%3D...`, escaped JSON, `Authorization: Basic ...`, connection-string credentials and keys such as `passwd`, `pwd`, `jwt` and `Set-Cookie` are covered at any depth.
- **Fail closed, no bypass.** Events, transactions, breadcrumbs and logs are dropped if scrubbing throws. A second deep pass scrubs stack-frame vars, spans, contexts and tags, feedback events included (only the reporter's own `contexts.feedback` and user are kept).
- **Tests.** `test/scrub-hardening.test.mts` covers long JWTs, varied key lengths, secrets straddling the truncation boundary, hostile 20k strings, key variants and fail-closed behaviour.

## Unreleased (2026-10-06): Sentry standard

Errors, logs and user feedback now go to the `modelcharter_web` Sentry project.

- **Scrubbing:** one shared scrubber (`lib/scrub.ts`) covers events, logs, breadcrumbs and
  transactions. It redacts emails, phone numbers, tokens, API keys and secret fields, strips
  query strings, caps strings at 10k characters before matching, uses linear-time patterns and
  drops the item if scrubbing ever throws. Feedback keeps the name and email people give us.
- **Logs:** console output is forwarded as Sentry logs from the browser, server and edge.
- **Errors as Issues:** `lib/observability.ts` (`captureServerError`, ids and codes only) is now
  called from the Stripe webhook, checkout, billing portal, checkout reconciliation, the alerts
  cron and the workspace writes, which used to log to the console and carry on. The webhook no
  longer echoes the raw signature error back to the caller.
- **Feedback:** a "Send feedback" button in the dashboard header (name and email prefilled) and
  in the site footer, opening Sentry's feedback form through a randomised tunnel route.
- Tests: `test/scrub.test.mts`, `test/feedback-button.test.mts`.

## Unreleased (2026-09-30): user journeys for OpenHelm

Refreshed `lib/openhelm-analytics*` from the shared service (adds `identify()` and
fixes the dataLayer shape: gtag.js ignores plain arrays, so commands are pushed as
`arguments`) and added the GA4 events OpenHelm reads. Nothing is sent unless
`NEXT_PUBLIC_GA_MEASUREMENT_ID` is set. All names live in `lib/analytics-events.ts`.

- **Acquisition:** `first_visit` (automatic), `sign_up`, `purchase`.
- **Set up governance:** `tool_triaged`, `policy_saved`, `attestation_link_created`.
- **Upgrade:** `begin_checkout`, `purchase`, `checkout_cancelled`.
- **Free tool:** `policy_exported` (copy, download, print) on the policy generator.
- **Return use:** `login`.
- **Failures:** `sign_up_failed`, `login_failed`, `tool_triage_failed`, `policy_save_failed`,
  `attestation_link_failed`, `checkout_failed`, `purchase_confirmation_failed`,
  `policy_export_failed`, each with a short `reason` code (never free text).
- **Who and which plan:** every event carries `oh_user_ref` (first 16 hex of SHA-256 of the
  Supabase user id, hashed on the server) and `oh_plan` (`free` or `paid`). `paid` means the
  workspace is on Team or Business (`orgs.plan`), which includes the 14-day trial.
- **`purchase`** is sent from the dashboard after the Checkout return has been verified with Stripe
  for this workspace, not on the redirect alone. Its value is what Checkout charged (0 during the
  trial, with `trial: true`). ModelCharter had no server-side `purchase` event, so none was moved.
- The Checkout route now redirects to `/pricing?checkout=failed&reason=...` instead of answering
  503 JSON when it cannot start a session, and Stripe's cancel URL is `/pricing?checkout=cancelled`.
  After a confirmed return the dashboard redirects to `/dashboard?upgraded=1&confirmed=<session>`.
- Dashboard server actions for the tool register, policy save and attestation links now return a
  result (`ActionResult`) instead of nothing, so failures can be reported.

## Unreleased (2026-09-30): hosting moves from Vercel to Helm7

- Hosting is Helm7 (self-hosted, Supabase unchanged). `vercel.json` is gone; the
  daily alerts schedule (`0 6 * * *`) is now a Helm7 cron service that calls
  `/api/cron/sync-alerts` from inside the web service with
  `Authorization: Bearer $CRON_SECRET`.
- `npm start` honours `$PORT`. `automaticVercelMonitors` dropped from the Sentry
  build config (it registers Vercel cron monitors, which no longer exist).
- The alerts cron compares its bearer token in constant time
  (`lib/cron-auth.ts`) and stays fail-closed: 503 with no `CRON_SECRET`, 401 on a
  wrong token.
- Privacy and Security pages name Helm7 as the host instead of Vercel.
- `test/no-vercel.test.mts` keeps Vercel packages, scripts, `vercel.json`,
  `maxDuration` and any mention of Vercel out of application code.
- The Skew Protection follow-up below no longer applies.

## Unreleased (2026-09-28): Sentry backlog, unknown Server Action noise

Fixes MODELCHARTER_WEB-2 (`Failed to find Server Action` on `POST /page`).
Not an application bug: the home page renders no Server Action (the actions in
`app/auth-actions.ts`, `app/dashboard/actions.ts` and `app/attest/[token]/actions.ts`
are only wired to the login/signup, dashboard and attestation
forms, each of which POSTs to its own page URL). The 6 events were one
2-second burst to `/index` (not a URL any ModelCharter link produces) from a single
Ashburn/us-east-1 datacenter address with a spoofed browser UA, 0 users. That is
a scanner replaying a garbage `Next-Action` id; Next rejects it with this exact
message before any app code runs. The same message is also what a genuinely
stale browser tab produces after a deploy, so it is now dropped via
`ignoreErrors` (`lib/sentry-filters.ts`, wired into `sentry.server.config.ts`
and `sentry.edge.config.ts`) instead of sitting in the backlog. Trade-off: real
skew is no longer visible in Sentry either. **Manual follow-up**: enable Vercel
Skew Protection for this project (Settings, Advanced, Skew Protection; needs a
Pro/Enterprise plan and a redeploy) to cover the genuine-skew case; Next.js 16
needs no `next.config` change for it.

## 2026-08-27: Production observability

- Added Sentry error, log, App Router request-failure and user-feedback monitoring.

## 2026-08-03: GEO audit fixes (WebSite schema, AI-crawler robots rules, llms.txt pricing)

Machine-readability audit for AI assistants/answer engines (GEO), following
the 2026-07-10 general SEO audit (90/100, no quick-win gaps). Found and
fixed four surface-level gaps a keyword/meta-tag audit would not catch:

- **JSON-LD.** Added a `WebSite` node (`lib/seo.ts` `websiteLd()`, rendered
  site-wide in `app/layout.tsx` next to the existing `Organization` node).
  `SoftwareApplication`, `FAQPage`, `Dataset`, `Article` and `BreadcrumbList`
  were already present and validated as well-formed JSON on every page type
  checked.
- **robots.txt.** `GPTBot`, `ChatGPT-User`, `ClaudeBot`, `Claude-User`,
  `Claude-SearchBot`, `PerplexityBot`, `Perplexity-User`, `Google-Extended`,
  `CCBot`, `Applebot-Extended` and `Amazonbot` are now named explicitly with
  the same allow rule as `*`, so AI-crawler access is deliberate rather than
  only implicit, and can't be silently narrowed by a future edit to the
  wildcard group.
- **llms.txt.** Added a `## Plans` section linking `/pricing` and listing
  the Free/Team/Business tiers from the existing `PLANS` source of truth;
  it previously described only the free tools.
- **Freshness.** `SITE.updated` (drives `sitemap.xml` `lastmod` and
  llms.txt's `Updated:` line) was bumped from 2026-06-26 to 2026-07-27; it
  had gone stale by over a month across two substantial blog content pushes
  (2026-07-19, 2026-07-27) that never touched it.
- **No public API/MCP server found** to audit as an "agent usability"
  surface; the product is a web dashboard + static marketing/content site.

Content coverage against `docs/seo_geo_content_plan.md`'s "Zero-Click & GEO
Champions" table was checked and is essentially complete (matching blog
posts exist for nist-ai-rmf, eu-ai-act, hipaa/gdpr, chatgpt/copilot privacy,
etc.), so no new content was added.

## Unreleased - 2026-08-26

- Subscription Checkout now returns its session ID to the signed-in dashboard.
  The return path verifies the organisation, Stripe-funded state, and live
  subscription before repairing a delayed webhook entitlement update.
- The webhook accepts only funded Checkout sessions, maps subscription status
  to Team/Business/Free correctly, and returns 5xx if an entitlement write
  fails so Stripe retries instead of silently losing a paid account.

## 2026-07-19: 15 new blog posts across Academy, News and Reviews

Added 15 fully-written, publication-ready posts on top of the existing 44,
targeting keywords from `docs/seo_geo_content_plan.md` not yet covered:
`ai policy`, `iso iec 23894`, `ai risk mitigation`, `ai and data protection`,
`responsible ai practices`, `ai trust risk and security management`,
`eu ai act risk categories`, `eu ai policy`, `ai ethics and governance`,
`ai and personal data`, `claude ai business`, `best ai marketing tools`,
`ai risk management software`, `ai usage policy`, `nist ai rmf`.

- **Format/category diversity.** 9 Academy posts (skyscraper, deep-dive,
  how-to, listicle, data study, case study), 3 News posts newsjacking the
  EU AI Act's 2 August 2026 high-risk deadline, the ICO's 2026 AI/ADM
  guidance work, and the ethics-governance regulatory convergence, and 3
  Reviews posts (Claude for Business, AI marketing tools, AI risk
  management software) - the first Reviews/News content on the site.
  `Post.category` (`"Academy" | "News" | "Reviews"`) added to the data
  model for this.
- **Length and depth.** Each post is 1,200+ words of body copy (checked
  programmatically), with a TL;DR, a sourced data table, an expert quote
  from an official body (NIST, ISO, ICO, Gartner, European Commission,
  Anthropic), 4-5 FAQs, and 3-6 internal links plus 2-5 external citations
  to primary sources (nist.gov, iso.org, ico.org.uk,
  digital-strategy.ec.europa.eu, anthropic.com).
- **Research.** Grounded in 2026 developments: the EU AI Act's Omnibus
  deferral and 2 August 2026 core deadline, the ICO's AI/ADM Code of
  Practice consultation and Recruitment Rewired findings, Anthropic's
  commercial data-training/retention terms, and the NIST AI RMF Playbook.
- **Images.** All 15 sourced live via the Unsplash MCP with photographer
  attribution; `images.unsplash.com` added to `next.config.ts` remote
  patterns alongside the existing Pexels domain.
- **Verification.** Full test suite, `tsc --noEmit`, `eslint` on changed
  files, and `next build` all green; confirmed all 15 new slugs render,
  appear on `/blog`, and are present in `sitemap.xml`.

## 2026-07-12: Blog content overhaul: full-spec rewrite of all 44 posts

Brought every existing blog post up to the publication-ready spec (length,
images, FAQs, tables, citations, attestation-grade sourcing) instead of
publishing new ones.

- **Data model.** `lib/posts.ts`'s `Post`/`PostSection` types gained `author`,
  `tldr`, `table`, `quote` and `faqs` fields. `PostSection.p` now supports
  inline `[text](url)` markdown links, parsed into real `<Link>`/`<a>`
  elements by a new `renderInline` helper in `app/blog/[slug]/page.tsx`.
- **Rendering.** The blog post page now renders a "Key takeaways" TL;DR box,
  a data table, a pull-quote, and an FAQ section (reusing the existing
  `FaqSection` component) with `FAQPage` JSON-LD alongside the existing
  `Article`/`BreadcrumbList` schema.
- **Images.** All 44 posts now have a featured image (11 were missing);
  sourced via the Pexels MCP integration with photographer attribution,
  matching the existing 33.
- **Content.** All 44 posts rewritten to 1,200-2,500 words (from an average
  of ~340) with TL;DRs, one data table and one sourced quote each, 3-5 FAQs,
  3-6 real internal links and 2-5 external citations per post (a shared,
  pre-verified citation kit: NIST AI RMF, EU AI Act, GDPR, HHS/HIPAA, ISO
  42001, AICPA SOC 2, and OpenAI/Microsoft/Anthropic/Google privacy pages).
  Author byline standardised to "ModelCharter Team". Keyword/date/slug
  preserved from the originals; titles and descriptions lightly tightened.
- **Style guardrail.** Found and fixed an em/en-dash regression the rewrite
  introduced (`test/no-em-dash.test.mts` guards against this as an
  AI-writing tell); all dashes normalised to plain hyphens across
  `lib/posts.ts`, plus a duplicate-dash bug in the new quote-attribution
  markup.
- **Verification.** Full test suite, lint and `next build` all green; spot-
  checked rendered HTML for TL;DR/table/quote/FAQ/schema/image presence;
  confirmed all 44 posts appear in `sitemap.xml`.

## 2026-07-07 (later): Supabase re-platform, weighted scoring, change alerts

Completed the work deferred from the Vetlark merge, on **Supabase** (the account
layer moved off Neon).

- **Neon to Supabase (full).** Replaced the custom Neon Postgres + bcrypt/jose
  JWT auth with Supabase Auth + Postgres + Row Level Security. New `@supabase/ssr`
  clients (`lib/supabase/{server,client,admin,middleware}`), root `middleware.ts`
  for session refresh, and SQL migrations under `supabase/migrations/` with RLS on
  every table, a security-definer org-membership helper in a private schema, and a
  `handle_new_user` trigger that gives each account a personal org. `lib/workspace`,
  the dashboard, the Stripe webhook and the public attestation page were rewritten
  onto Supabase (the webhook + attest + cron use the service-role client). Removed
  `@neondatabase/serverless`, `bcryptjs`, `jose` and `db/`, `scripts/migrate.mjs`.
- **Weighted-coverage risk model.** `lib/risk.ts` is now a weighted average over
  only the verified signals, rescaled to 0-100, with a `coverage` metric. Unknown
  facts lower confidence instead of silently counting as risk, and a tool with
  thin evidence (or that trains on your data by default) can never be rated Low.
- **Fact-change detection + alerts.** `lib/fact-signature.ts` diffs the current
  catalog against a stored snapshot of watched fact values. A daily cron
  (`/api/cron/sync-alerts`, fail-closed on `CRON_SECRET`, scheduled in
  `vercel.json`) raises an alert for any team watching a tool whose facts changed.
  New Supabase tables (`tool_fact_snapshots`, `tracked_tools`, `tool_alerts`), a
  "Watch" toggle on the tool register, and a change-alerts panel on the dashboard.
- **Tests.** New `test/fact-signature.test.mts`; `risk` tests rewritten for the
  coverage model. Full suite green; build passes.

Note: the code, migrations and RLS are complete and build green with an empty env
(the account layer degrades to a setup-pending state). Applying the migrations and
verifying auth end-to-end needs a live Supabase project (`NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`).

## 2026-07-07: Merge Vetlark (catalog, registry pages, tools, content)

Folded the genuinely additive parts of the retired Vetlark prototype (the same
product, built independently by another team) into ModelCharter, adapted to the
Neon/static stack. Nothing Supabase-specific was ported. All additions are
public, static and no-DB.

- **Directory expanded 22 to 60 tools.** Merged 38 net-new AI tools from Vetlark's
  catalog into `data/ai-tools.json`, mapped faithfully to our schema with sources
  preserved. Four unsourced "pending verification" stubs were deliberately dropped
  to keep the honesty contract. Added two categories (customer support, sales).
- **Registry answer pages.** `/tools/{slug}/{hipaa|gdpr|soc2|iso27001|training}`,
  the head-term "Is X HIPAA compliant?" / "Does X train on your data?" pages,
  answered from the same sourced facts (about 300 pages). Linked from each tool
  profile. `lib/registry-questions.ts`.
- **Compliance hubs.** `/compliance` and `/compliance/{hipaa|gdpr|soc-2|iso-27001|no-training}`
  plus industry hubs (healthcare, legal, finance, enterprise), each listing the
  tools that pass, computed from the facts. `lib/registry-frameworks.ts`.
- **Comparisons.** `/compare/{a}-vs-{b}` side-by-side pages; popular pairs are
  pre-rendered, any valid pair renders on demand. `lib/compare.ts`.
- **Free AI vendor risk assessment tool** at `/ai-vendor-risk-assessment`: pick a
  tool and your data types for an explainable approve / conditional / reject
  verdict, with CSV export. Pure engine in `lib/risk-assessment.ts` + `lib/csv.ts`.
- **Glossary.** `/glossary` and `/glossary/{term}`: 10 definitional pages (HIPAA
  BAA, SOC 2, GDPR DPA, subprocessors, model training, shadow AI and more).
- **3 new blog posts** ported and rewritten (consumer vs business tiers, how to vet
  an AI tool, shadow AI). Cannibalising posts (duplicating the new registry pages)
  were intentionally NOT ported.
- **Wiring.** Nav, footer, sitemap and `llms.txt` updated for every new surface.
  New tests in `test/registry.test.mts`. Build now emits ~496 static pages.

Deliberately deferred (recommended next): adopt Vetlark's weighted-coverage
scoring model, and its fact-signature change-detection + alerting (both need a
Neon migration and dashboard work).

## 2026-06-26: Rebrand to ModelCharter

Full rebrand from Greenlightly to ModelCharter across all source files, metadata,
legal copy, tests, package configuration and deployment config. Domain updated to
modelcharter.com; all @greenlightly.com email addresses updated to @modelcharter.com.
Hero tagline updated to "Charter your AI at work." Auth session cookie renamed from
gl_session to mc_session (existing sessions will require re-login).

## 2026-06-19 (later): Premium redesign, interactive illustrations, bug fixes

- **New visual identity.** Moved off the default emerald-on-white look to a warm
  paper background, a deep pine brand scale, a Fraunces display serif paired with
  Inter, and a traffic-signal motif (stop / caution / go) that maps directly to
  the risk bands. New signal logo mark, header, footer and shared button system.
- **Interactive, abstract product illustrations.** The home hero now shows a live
  "tool register" console (real tool names and risk bands) that cycles on its own,
  pauses on hover and lets you tap a tool to change its signal. New reusable app
  mockups for the policy document, the risk directory (with a radial risk gauge)
  and attestations, all fed by real data so they never drift from the app.
- **UI mockups across the marketing site.** Every "how it works" step now shows the
  surface it describes, framed in an app window. Pricing, directory, frameworks,
  blog and the rest were rebuilt around shared page primitives.
- **Removed the AI-design tells.** Stripped every em and en dash from user-facing
  copy and rewrote the phrasing in a plainer founder voice. Added a test that fails
  the build if an em or en dash reappears in any source string.
- **Bug fixes.** Stripe Business upgrades now provision the correct plan (session
  metadata was missing, so the webhook defaulted everyone to Team); session cookies
  are only `Secure` in production (they silently broke local-dev login); the Business
  upgrade button disables itself when no price is configured; the personal-org
  creation race no longer throws on a brand-new account's first load; attestation
  links require a saved policy; and every workspace read now verifies org membership
  in-query so a tenant can never read another tenant's data.

## 2026-06-19: Real product: live signup, dashboard & billing

- **Accounts are live.** Replaced the env-gated stub with real email+password
  auth (bcryptjs + jose JWT) on **Neon Postgres** (provisioned via Vercel
  Marketplace). Signup → workspace works end-to-end, no external provider.
- **Stripe billing live (test mode):** real Checkout for Team/Business, webhook
  updates the plan, customer billing portal, and paid-feature gating
  (attestations are Team+).
- **Trust & legal pages:** Privacy, Terms, Security and Contact (a compliance
  product needs them); linked from the footer and signup.
- **Directory search/filter:** search by tool/vendor + filter by category and
  risk band, with empty states.
- **Marketing:** real stats band (computed from the dataset), honest
  positioning vs enterprise tools.

## 2026-06-18 — Initial launch

First public release of ModelCharter — AI governance for teams without a
compliance department.

### Public (live, no backend)
- **AI Usage Policy Generator** — tailored, downloadable (Markdown / PDF), no signup.
- **AI Tool Risk Directory** — 22 popular AI tools rated for default at-work use,
  with data-handling facts sourced from each vendor's own policies (unverifiable
  facts shown as "Unverified", never guessed) and a transparent risk score.
- Programmatic per-tool pages ("Is X safe for work?").
- Framework guides: EU AI Act, NIST AI RMF, ISO 42001, SOC 2.
- SEO blog (5 launch posts) and GEO artifacts (JSON-LD, `llms.txt`, sitemap).

### Account / paid (env-gated — see SETUP.md)
- Supabase magic-link auth + RLS multi-tenant workspace.
- AI tool register (approve / restrict / review / prohibited).
- Versioned company AI policy + employee attestation links with a public sign page.
- Stripe Team ($49/mo) and Business ($149/mo) plans with checkout + webhook.

### Engineering
- Next.js 16 (App Router, TS) + Tailwind 4 on Vercel; public site fully static/ISR.
- 456 unit assertions across policy generation, risk scoring, dataset integrity,
  SEO builders and frameworks.

Generated Node analytics tests assert the empty error count without narrowing the mutable collection to `never[]`; storage-error checks remain unchanged.

The full test command now includes the existing Vitest billing guards. Remove unnecessary `any` casts in SEO tests and encode JSX apostrophes without changing rendered copy, so the existing lint checks can pass.

2026-11-06: The shared GA bootstrap disables implicit page views before startup, so the explicit route tracker owns the initial and subsequent SPA page views. Product value and active-return events remain enabled.

Page-view deduplication uses the actual browser URL at emission, preventing a stale React snapshot from double-counting URL hydration. The four-case Node check runs as `pageview-startup.check.mjs`, independently of Vitest discovery.
