# Link and keyword sweep, 11 Dec 2026

Search Console property `sc-domain:modelcharter.com`, 90 days to 10 Dec 2026. Volumes are US Keyword Planner averages checked 11 Dec. Nothing here was noindexed, redirected or deleted.

## Applied (see CHANGELOG)

- Cluster-driven related links on every page type (`lib/related.ts`).
- Titles and snippets fit to 60 and 160 characters; brand dropped before a title is cut.
- Answer-page titles name the DPA, report, BAA, certificate or opt-out status.
- Five guide retitles; plan section 6 corrected with US volumes.

## What the data says

- 230 of 300 answer pages are indexable (the rest have an unverified answer and are already `noindex`). The pages at positions 5 to 9 with about 1,000 impressions and one click are the cheapest wins: `/tools/devin/soc2` (1,233 at 6.8), `/tools/asana-ai/gdpr` (1,001 at 9.3), `/tools/synthesia/gdpr` (1,003 at 5.7), `/tools/asana-ai/training` (968 at 8.3), `/tools/elevenlabs/gdpr` (569 at 7.1, 6 clicks). Re-read their click rate in about six weeks.
- Many query rows are pasted prompts and quoted search operators, not real demand. They were ignored.
- "<tool> dpa" is a real pattern (elevenlabs dpa 131 impressions at 6.5; cursor dpa 24 at 7.4). It is small in Planner (30 a month) but it is the one query shape where the answer pages are the right result.
- `/compliance/gdpr` (852 at 70) and `/compliance/soc-2` (341 at 61) rank far below the answer pages for the same tools. They now receive links from every GDPR and SOC 2 answer page.

## Proposals for a person to approve

1. **Near-duplicate guides.** These groups answer the same query and probably split rankings. Suggested: keep the first slug, fold the rest into it as sections, then 301 the others. Check impressions per slug first.
   - AI governance: `what-is-ai-governance`, `ai-governance-framework-guide`, `ai-governance-software-guide`, `ai-governance-tools-guide`, `enterprise-ai-governance`, `model-ai-governance-frameworks`.
   - AI usage policy: `how-to-write-an-ai-usage-policy`, `ai-usage-policy-that-works`, `ai-acceptable-use-policy`, `ai-policy-template`, `ai-policy-for-employees`, `what-is-an-ai-policy`, `generative-ai-policy-guide`.
   - AI risk: `ai-risk-management-guide`, `what-is-ai-risk`, `how-to-mitigate-ai-risk`, `ai-risk-management-framework-guide`.
   - NIST: `nist-ai-risk-management-framework`, `nist-ai-rmf-playbook-implementation`, `nist-risk-management-frameworks-compared`.
   - Best tools: `best-ai-tools-for-business`, `best-ai-tools-for-small-business`.
   - Responsible AI: `responsible-ai-guide`, `responsible-ai-practices-checklist`, `responsible-use-of-ai`.
   - Shadow AI: `what-is-shadow-ai`, `shadow-ai-tools-at-work` (and `/glossary/shadow-ai`).
2. **`/ai-vendor-risk-assessment` (605 impressions at 83) and `/blog/ai-vendor-risk-assessment` (520 at 65)** target the same phrase (30 a month). Pick one as the main page; point the other at it with a canonical or fold it in.
3. **`/blog/code-of-conduct-for-ai`** (268 impressions, 3 clicks) targets a phrase with 10 searches a month. Keep, do not extend.
4. **`/blog/ai-trism-explained`** (952 at 63) has 320 searches a month for "ai trism" and a CPC of about 9 to 39 dollars. It is the best-value guide to rewrite for depth before adding anything new.
5. **Glossary vs hub vs framework for ISO 27001.** `/glossary/iso-27001` (416 at 63) is the only ISO 27001 explainer; a head term of 18,100 a month deserves one thick guide with the tool list, but it is a long climb. Only worth it if Search Console shows page-two movement after the links settle.
6. **Unverified answer pages (70 of 300)** stay `noindex`. Verifying the vendor facts is the way to add indexable pages, not writing new ones.

## Not done

- No `next build`; no deploy check (a deploy takes about an hour).
- Sitemap unchanged, so none submitted.
- No new pages.
