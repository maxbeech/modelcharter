import { TOOLS } from "../lib/ai-tools.ts";
import { POSTS } from "../lib/posts.ts";
import { allQuestions } from "../lib/registry-questions.ts";
import { HUBS, USE_CASES } from "../lib/registry-frameworks.ts";
import { FRAMEWORKS } from "../lib/frameworks.ts";
import { GLOSSARY } from "../lib/glossary.ts";
import { resolveTitle, resolveDescription, TITLE_BUDGET, DESCRIPTION_BUDGET } from "../lib/seo.ts";
import {
  CLUSTERS, LIFT_GUIDES, TOOL_GUIDES, QUESTION_GUIDES, HUB_GUIDES, TERM_GUIDES, FRAMEWORK_GUIDES,
  clusteredGuides, relatedForGuide, guidesForTool, rank,
} from "../lib/related.ts";
import { POST_SEO } from "../lib/seo-overrides.ts";
import { eq, ok, done } from "./_assert.mts";

const post = new Set(POSTS.map((p) => p.slug));
const lists: [string, string[]][] = [
  ["lift", LIFT_GUIDES],
  ...Object.entries(CLUSTERS).map(([k, c]) => [`cluster ${k}`, c.guides] as [string, string[]]),
  ...Object.entries(TOOL_GUIDES).map(([k, v]) => [`tool ${k}`, v] as [string, string[]]),
  ...Object.entries(QUESTION_GUIDES).map(([k, v]) => [`question ${k}`, v] as [string, string[]]),
  ...Object.entries(HUB_GUIDES).map(([k, v]) => [`hub ${k}`, v] as [string, string[]]),
  ...Object.entries(TERM_GUIDES).map(([k, v]) => [`term ${k}`, v] as [string, string[]]),
  ...Object.entries(FRAMEWORK_GUIDES).map(([k, v]) => [`framework ${k}`, v] as [string, string[]]),
];
for (const [name, slugs] of lists) {
  const missing = slugs.filter((s) => !post.has(s));
  eq(missing, [], `${name}: every slug is a real guide`);
}

// Keys must name real pages.
ok(Object.keys(TOOL_GUIDES).every((s) => TOOLS.some((t) => t.slug === s)), "TOOL_GUIDES keys are tools");
eq(Object.keys(QUESTION_GUIDES).sort(), allQuestions().map((q) => q.slug).sort(), "a guide list for every question");
ok(HUBS.every((h) => (HUB_GUIDES[h.slug] ?? []).length >= 3), "every compliance hub has at least 3 guides");
ok(USE_CASES.every((u) => (HUB_GUIDES[u.slug] ?? []).length >= 3), "every use-case page has at least 3 guides");
ok(GLOSSARY.every((t) => (TERM_GUIDES[t.slug] ?? []).length >= 3), "every glossary term has at least 3 guides");
ok(FRAMEWORKS.every((f) => (FRAMEWORK_GUIDES[f.slug] ?? []).length >= 3), "every framework has at least 3 guides");
ok(TOOLS.every((t) => guidesForTool(t.slug, 4).length === 4), "every tool gets 4 guides");

// Every guide: clustered, and linked to at least 3 other guides.
const clustered = new Set(clusteredGuides());
eq(POSTS.filter((p) => !clustered.has(p.slug)).map((p) => p.slug), [], "every guide is in a cluster");
for (const p of POSTS) {
  const r = relatedForGuide(p.slug, 6);
  ok(r.guides.length >= 3, `${p.slug}: at least 3 related guides (got ${r.guides.length})`);
  ok(!r.guides.includes(p.slug), `${p.slug}: never links to itself`);
  ok(r.surfaces.length >= 1, `${p.slug}: at least one registry page`);
}
// Together the related lists reach every guide, so none is an orphan.
const reached = new Set(POSTS.flatMap((p) => relatedForGuide(p.slug, 6).guides));
eq(POSTS.filter((p) => !reached.has(p.slug)).map((p) => p.slug), [], "every guide is linked from another guide");

// Lift guides come first among equals.
eq(rank(["zzz", "ai-privacy-concerns"]), ["ai-privacy-concerns", "zzz"], "rank puts lift guides first");

// Surface links point at real route shapes.
const hrefs = Object.values(CLUSTERS).flatMap((c) => c.surfaces.map((s) => s.href));
ok(hrefs.every((h) => h.startsWith("/") && !h.includes("//")), "surface hrefs are site-relative");
for (const h of hrefs) {
  const m = h.match(/^\/tools\/([^/]+)$/);
  if (m) ok(TOOLS.some((t) => t.slug === m[1]), `${h} is a real tool`);
  const f = h.match(/^\/frameworks\/([^/]+)$/);
  if (f) ok(FRAMEWORKS.some((x) => x.slug === f[1]), `${h} is a real framework`);
  const g = h.match(/^\/glossary\/([^/]+)$/);
  if (g) ok(GLOSSARY.some((x) => x.slug === g[1]), `${h} is a real glossary term`);
  const c = h.match(/^\/compliance\/([^/]+)$/);
  if (c) ok(HUBS.some((x) => x.slug === c[1]), `${h} is a real hub`);
}

// Title and snippet fitting.
eq(resolveTitle(["A".repeat(50), "short"]).withBrand, false, "a title too long with the brand loses the brand, not words");
eq(resolveTitle(["Short title"]).title, "Short title · ModelCharter", "a short title keeps the brand");
ok(resolveTitle(["A".repeat(90), "B".repeat(50)]).title === "B".repeat(50), "the first candidate that fits wins");
ok(resolveDescription(["x".repeat(200)]).length <= DESCRIPTION_BUDGET, "an over-long snippet is cut to budget");
eq(resolveDescription(["x".repeat(200), "ok"]), "x".repeat(200).length > DESCRIPTION_BUDGET ? "ok" : "", "a later snippet that fits is used");

// Every title candidate list ends in something that fits, for every tool.
for (const q of allQuestions()) {
  for (const t of TOOLS) {
    const c = q.titles(t.name);
    const last = c[c.length - 1];
    ok(last.length <= TITLE_BUDGET, `${t.slug}/${q.slug}: shortest candidate fits 60 (${last.length})`);
    ok(c.some((x) => x.includes(t.name)), `${t.slug}/${q.slug}: a candidate names the tool`);
  }
}
ok(allQuestions().find((q) => q.slug === "gdpr")!.titles("ElevenLabs")[0].includes("DPA"), "GDPR question title names the DPA");

// Post overrides: real posts, fit the budgets, no em dash.
for (const [slug, o] of Object.entries(POST_SEO)) {
  ok(post.has(slug), `${slug}: override targets a real post`);
  for (const t of o.titles ?? []) ok(t.length <= TITLE_BUDGET, `${slug}: override title fits 60 (${t.length})`);
  if (o.description) ok(o.description.length <= DESCRIPTION_BUDGET, `${slug}: override snippet fits 160 (${o.description.length})`);
  ok(![...(o.titles ?? []), o.description ?? ""].some((s) => s.includes("—")), `${slug}: no em dash`);
}
// Posts that already fit stay as they were.
ok(POSTS.every((p) => p.title.length <= TITLE_BUDGET || p.slug in POST_SEO), "every over-long guide title has an override");
ok(POSTS.every((p) => p.description.length <= DESCRIPTION_BUDGET || (POST_SEO[p.slug]?.description ?? "").length > 0), "every over-long guide snippet has an override");

done("related-links");
