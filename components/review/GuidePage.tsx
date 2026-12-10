import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { FaqSection, PageHero } from "@/components/page";
import { Section, Eyebrow } from "@/components/ui";
import { breadcrumbLd, faqLd, pageMeta } from "@/lib/seo";
import type { AgreementGuide } from "@/lib/review/guides";
import { AgreementUploader } from "./AgreementUploader";

// One template for every agreement guide, so the BAA and DPA pages stay in
// step. Content lives in lib/review/guides.ts.

export function guideMetadata(g: AgreementGuide): Metadata {
  return pageMeta({ title: g.metaTitle, description: g.metaDescription, path: `/${g.slug}`, keywords: g.keywords });
}

export function GuidePage({ guide: g }: { guide: AgreementGuide }) {
  const c = g.checklist;
  return (
    <>
      <JsonLd data={faqLd(g.faqs)} />
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: c.name, path: `/${g.slug}` }])} />

      <PageHero eyebrow={g.eyebrow} title={g.title} intro={g.intro} />

      <Section className="py-14 sm:py-16">
        <div className="max-w-3xl">
          <Eyebrow>Free checker</Eyebrow>
          <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Check your {c.short} now</h2>
          <p className="mt-2 text-ink-soft">Upload the vendor&apos;s {c.short} and see which of the {c.items.length} requirements it covers, with the exact wording and page for each.</p>
        </div>
        <div className="mt-7 max-w-3xl">
          <AgreementUploader mode="public" signupHref="/signup" />
        </div>
      </Section>

      <div className="border-t border-line bg-white">
        <Section className="py-16 sm:py-20">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <Eyebrow>When you need one</Eyebrow>
              <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-ink-soft">
                {g.when.map((p) => <p key={p}>{p}</p>)}
              </div>
            </div>
            <div>
              <Eyebrow>What it must include</Eyebrow>
              <p className="mt-3 text-sm text-ink-faint">Required by {c.basis}.</p>
              <ol className="mt-5 divide-y divide-line rounded-2xl border border-line">
                {c.items.map((item, i) => (
                  <li key={item.id} className="flex gap-4 px-5 py-4">
                    <span className="mt-0.5 font-display text-sm font-semibold text-brand-600 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                    <div>
                      <p className="font-semibold text-ink">{item.label}</p>
                      <p className="mt-1 text-sm leading-relaxed text-ink-soft">{item.requirement}</p>
                      {item.cite && <p className="mt-1 text-xs text-ink-faint">{item.cite}</p>}
                    </div>
                  </li>
                ))}
              </ol>
              <p className="mt-3 text-xs text-ink-faint">
                Source: <a href={g.sourceUrl} className="underline decoration-line-strong underline-offset-2 hover:text-ink" rel="noopener" target="_blank">{g.sourceLabel}</a>
              </p>
            </div>
          </div>
        </Section>
      </div>

      <Section className="py-16 sm:py-20">
        <Eyebrow>Where vendor templates fall short</Eyebrow>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {g.gaps.map((gap) => (
            <div key={gap.title} className="rounded-2xl border border-line bg-white p-6">
              <p className="font-semibold text-ink">{gap.title}</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{gap.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-line bg-paper p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <p className="font-display text-xl font-semibold text-ink">One file for every vendor you rely on</p>
            <p className="mt-1 text-sm text-ink-soft">Keep each {c.short} with the contract it belongs to, and get a reminder before anything renews.</p>
          </div>
          <Link href="/vendor-files" className="shrink-0 rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800">See vendor files</Link>
        </div>
      </Section>

      <FaqSection faqs={g.faqs} />
    </>
  );
}
