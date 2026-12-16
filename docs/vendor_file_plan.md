# Vendor files: build plan

Plan date: 2026-12-10. Supersedes the "what next" part of `docs/monetisation_plan.md`. The HIPAA AI Kit stays on sale.

## Why

The traffic that clicks today lands on vendor diligence pages ("elevenlabs gdpr", "cursor dpa") and leaves. Every narrow route we sized was small. The biggest realistic pools are contract management (about 10k US searches a month, high CPCs) and informational BAA/DPA traffic (about 33k a month). One product covers both: a file per vendor holding what you signed, what the vendor does with your data, and when you next have to act.

## Positioning

- **Customer:** small teams with no procurement or legal function. Practice managers, ops leads and founders of 5 to 200 person companies. The healthcare practices we already target are a strong subset, because every vendor touching patient data needs a BAA.
- **Problem:** contracts auto-renew before anyone reads the notice clause, nobody can say which vendors hold customer or patient data, and a BAA or DPA is signed without checking that it says what the law requires.
- **Promise:** upload a contract and get its dates, renewal terms and data terms in a minute, each with the quote and page it came from. Get told before the notice window closes.

## Offer

| | Free | Pro ($39/month) |
|---|---|---|
| Agreement checker (BAA, DPA, MSA, order form), no account | 3 a day | |
| Vendor files | 3 | Unlimited |
| Document reviews | 5 in total | 200 a month (fair use) |
| Renewal and notice reminders | Yes | Yes |
| Original documents stored | Yes | Yes |
| HIPAA AI Kit features (sign-off links, evidence pack) | No | Included |

Free stops short of the job on purpose: three vendor files is enough to feel the value, and not enough to run a real vendor list. The kit stays a $99 one-off for practices who only want the HIPAA paperwork.

## How it works

1. **Read.** `unpdf` pulls the text layer page by page. A scan with no text layer is refused with a reason, never guessed at. Pasted text is accepted as page 1.
2. **Review.** One model call (`lib/ai/llm.ts`) returns the document type, parties, key terms, the checklist for that type, and red flags. Every finding carries a quote and page. The provider is chosen by configuration only: the Claude API (`claude-opus-5-5`, structured outputs, server-side refusal fallback) when `ANTHROPIC_API_KEY` is set, otherwise OpenRouter. A failed call is an explicit error and the user's allowance is refunded; there is no keyword fallback. The schema keeps under the API's 16 union-typed fields by using `""` and `0` for an absent quote or page.
3. **Verify.** The server checks every quote against the extracted text. A finding whose quote cannot be found is marked unverified in the UI rather than shown as fact.
4. **Compute.** Deadlines are computed deterministically (`lib/review/deadlines.ts`): term end rolled forward through renewals, the last day to give notice, and the next action. The model never does date arithmetic.
5. **Correct.** The user can override any extracted date. The override is what the reminders use.
6. **Remind.** The Helm7 cron `vendor-reminders` calls `/api/cron/vendor-reminders` daily at 13:15 UTC. It records a reminder 30 and 7 days before each notice deadline and term end, and emails workspace members once ThreadCamp is configured (`THREADCAMP_API_KEY`, `THREADCAMP_FROM_EMAIL`). Until then the dates show on the dashboard and the cron reports `mail: not_configured`.

## Checklists (single source: `lib/review/checklists.ts`)

- **BAA:** the required provisions of 45 CFR 164.504(e)(2), plus the termination right in 164.504(e)(2)(iii).
- **DPA:** GDPR Article 28(3), points (a) to (h) and the processing details in its opening paragraph.
- **Commercial (MSA, SaaS terms, order form):** term and renewal, notice to cancel, price increases, liability cap, data return and deletion, breach notice timing, use of your data to train AI, subprocessor changes, governing law.

The same definitions drive the prompt, the result UI and the public guide pages, so they can never disagree.

## Surfaces

- `/vendor-files`: product landing page. Targets "contract management software for small business", "vendor contract management", "contract renewal tracking".
- `/agreement-checker`: the free checker, no account. Front door for the review engine.
- `/business-associate-agreement`: guide to the required provisions, with the checker embedded. Targets "business associate agreement" (27k), "hipaa baa", "baa agreement".
- `/data-processing-agreement`: Article 28 guide with the checker embedded. Targets "data processing agreement", "dpa gdpr".
- `/dashboard/vendors` and `/dashboard/vendors/[id]`: the vendor list with an upcoming-deadline timeline, and the vendor file itself.
- Homepage section, nav item, pricing page, sitemap and `llms.txt` entries.

## Data model (Supabase, RLS on every table)

- `vendors`: org_id, name, website, tool_slug (links to the directory when it matches), status, annual_cost, owner, notes.
- `vendor_documents`: vendor_id, org_id, kind, file name, storage path, page count, review JSON, model, status, error, plus the effective terms as columns (effective date, end date, auto-renews, renewal months, notice days) and the user's overrides.
- `vendor_reminders`: one row per reminder sent, unique on (document, kind, due date), so the cron never repeats itself.
- `review_requests`: service-role only. Hashed IP and org usage for rate limits.
- Storage bucket `vendor-docs` (private). Objects live under `<org_id>/`, and storage RLS restricts them to members.
- `orgs.kit_purchased_at`, so a kit buyer who later cancels Pro keeps the kit.

## Billing

- Stripe product "ModelCharter Pro" (`prod_Vmj3GSxFZgXgEe`), $39 monthly price `price_1Ul9azLqqMfsCWg2JQELWAKR` (lookup key `modelcharter_pro`), set as `NEXT_PUBLIC_STRIPE_PRICE_PRO` on Helm7. The webhook gate picks it up by name.
- Checkout runs in subscription mode for Pro and payment mode for the kit. The webhook maps subscription status to `pro` or back to the kit or free.
- The billing portal (already built) handles cancellation.

## Not in this build

- Agent API and MCP for reviews. Worth adding once the human product shows pull.
- Automatic fetching of vendors' public DPAs and subprocessor lists for change monitoring.
- Email ingestion of contracts.

## Measures and kill rule

- Events: `agreement_checked`, `vendor_created`, `document_reviewed`, `begin_checkout` and `purchase` for Pro.
- Review on 2027-01-31 alongside the existing kit review. If the checker pages have fewer than 300 clicks a month and there are no Pro trials, park the paid product and keep the checker as a free tool.

## Build status (2026-12-10)

Shipped: data layer and RLS, review engine, public checker, BAA and DPA guides, `/vendor-files`, vendor workspace, dashboard and billing changes, homepage section, reminders cron, Stripe Pro price, Helm7 secrets. Tests: `test/review.test.mts`, `test/llm.test.mts`, `test/sql/vendor-files.test.sql` (run by `test/rls.test.mts`).

Reminder emails go through ThreadCamp (`THREADCAMP_API_KEY`, `THREADCAMP_FROM_EMAIL`, set on Helm7 on 2026-12-16), sent from hello@mail.modelcharter.com.
