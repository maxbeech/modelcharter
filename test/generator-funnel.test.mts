// Generator funnel events: the registered names, the entry-code guard, the
// dataLayer shape of a sent event, and that each CTA and the generator are wired
// to the right entry code. Source checks read the component files so a CTA that
// silently loses its tracker fails here.
process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "G-TEST12345";

import { readFileSync } from "node:fs";

const { eq, ok, done } = await import("./_assert.mts");
const {
  analyticsEvents, GENERATOR_ENTRIES, generatorEntry, generatorSurface, trackEvent,
} = await import("../lib/analytics-events.ts");

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");

// -- registered names --------------------------------------------------------------
const newEvents = [analyticsEvents.generatorCtaClick, analyticsEvents.generatorFormStart, analyticsEvents.policyPreviewShown];
eq(newEvents, ["generator_cta_click", "generator_form_start", "policy_preview_shown"], "the three generator events have their contract names");
for (const name of Object.values(analyticsEvents)) {
  ok(/^[a-z][a-z0-9_]{0,39}$/.test(name), `event name "${name}" is snake_case and at most 40 characters`);
}

// -- entry guard --------------------------------------------------------------------
eq([...GENERATOR_ENTRIES], ["home_hero", "home_final", "tool_page"], "entry codes are the three CTA positions");
for (const code of GENERATOR_ENTRIES) eq(generatorEntry(code), code, `entry "${code}" is accepted`);
for (const bad of ["Home Hero", "https://example.com/x", "home_hero ", "", null, undefined, 42, "user@example.com"]) {
  eq(generatorEntry(bad), null, `entry ${JSON.stringify(bad)} is refused, not sent`);
}
eq(generatorSurface(true), "dashboard", "a save action means the dashboard copy");
eq(generatorSurface(false), "public", "no save action means the public generator");

// -- dataLayer shape ----------------------------------------------------------------
const layer: unknown[] = [];
(globalThis as { window?: unknown }).window = { dataLayer: layer, location: { href: "https://www.modelcharter.com/" } };
const sent = trackEvent(analyticsEvents.generatorCtaClick, { entry: "home_hero" });
ok(sent, "trackEvent reports it recorded the event when measurement is configured");
const command = Array.from(layer[0] as ArrayLike<unknown>);
eq(command, ["event", "generator_cta_click", { entry: "home_hero" }], "the CTA event is queued as a gtag event with only its entry code");

// -- wiring: each CTA carries its entry code --------------------------------------
const hero = read("../components/home.tsx");
const finalCta = read("../components/home-extra.tsx");
const toolPage = read("../app/tools/[slug]/page.tsx");
const generator = read("../components/PolicyGenerator.tsx");
const link = read("../components/GeneratorLink.tsx");

ok(/<GeneratorLink entry="home_hero" href="\/ai-usage-policy-generator\?preset=healthcare"/.test(hero), "the hero CTA is tracked as home_hero");
ok(/<GeneratorLink entry="home_final" href="\/ai-usage-policy-generator"[^>]*>Start now<\/GeneratorLink>/.test(finalCta), "the final CTA is tracked as home_final");
ok(/<GeneratorLink entry="tool_page" href="\/ai-usage-policy-generator"[^>]*>Generate a policy →<\/GeneratorLink>/.test(toolPage), "the tool-page link is tracked as tool_page");
ok(!/href="\/ai-usage-policy-generator\?preset=healthcare"[^>]*>Write your free HIPAA AI policy/.test(hero.replace(/<GeneratorLink[^>]*>/, "")), "no untracked copy of the hero CTA remains");
ok(link.includes('"use client"') && link.includes("analyticsEvents.generatorCtaClick"), "GeneratorLink is a client island that sends generator_cta_click");

// -- generator stage events ----------------------------------------------------------
ok(generator.includes("analyticsEvents.generatorFormStart") && generator.includes("noteFormStart"), "the first form interaction sends generator_form_start");
ok(/onChangeCapture=\{noteFormStart\}/.test(generator) && /onClickCapture=\{noteFormStart\}/.test(generator), "form changes and toggle clicks both count as the first interaction");
ok(generator.includes("analyticsEvents.policyPreviewShown"), "the rendered preview sends policy_preview_shown");
ok(!/generator_form_start|policy_preview_shown/.test(generator.replace(/analyticsEvents\.\w+/g, "")), "stage events use the registered constants, not string literals");

done("generator-funnel");
