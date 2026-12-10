import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { FaqSection } from "@/components/page";
import { Section, Eyebrow, Pill, btn } from "@/components/ui";
import { ReviewReport } from "@/components/review/ReviewReport";
import { Expandable } from "@/components/review/Expandable";
import { SampleReviewCard, SAMPLE } from "@/components/review/SampleReview";
import { LIMITS, PLANS, PRO, SITE } from "@/lib/site";
import { breadcrumbLd, faqLd, pageMeta, softwareAppLd } from "@/lib/seo";

// Landing page for Pro. The example is a real review of Dropbox's published
// DPA, stored as the engine returned it (lib/review/samples), not a mock-up.
export const revalidate = 604800;

const DESCRIPTION = "Keep every vendor's contract, BAA and DPA in one place. Each one is read for you, with the renewal date, notice deadline and missing clauses quoted from the document, and you get an email before anything renews.";

export const metadata = pageMeta({
  title: "Vendor files: contracts, BAAs and DPAs, read and tracked",
  description: DESCRIPTION,
  path: "/vendor-files",
  keywords: ["vendor management for small business", "contract renewal reminders", "saas contract management", "vendor contract tracking", "baa tracking"],
});

const sample = SAMPLE;

const STEPS = [
  { n: "01", t: "Add a vendor", d: "Type the name. If it is an AI tool we track, its data facts are linked in." },
  { n: "02", t: "Drop in the agreement", d: "The contract, order form, BAA or DPA. Each one is read in about a minute and filed with the original." },
  { n: "03", t: "Hear from us before it matters", d: "An email 30 days and 7 days before the last day to cancel, or before an agreement ends." },
];

const FAQS = [
  { q: "Who is this for?", a: "Small teams without a procurement or legal department: practices, agencies, startups. Anyone who has been caught by an auto-renewal or asked for a BAA they could not find." },
  { q: "How does it know the dates?", a: "It reads the term, renewal and notice clauses and works the deadlines out from them. Each date shows the sentence it came from. If the wording is unclear it says so, and you can correct the dates yourself." },
  { q: "Where are my documents kept?", a: "In private storage that only people in your workspace can open. We never use them to train anything." },
  { q: "What does it cost?", a: `Free for ${LIMITS.freeVendors} vendors and ${LIMITS.freeReviews} document reviews in total. Pro is $${PRO.price} a month for unlimited vendors and up to ${LIMITS.proReviewsPerMonth} reviews a month.` },
  { q: "Is the review legal advice?", a: "No. It is a careful first read that points you at the clauses that matter. Check anything important with an advisor." },
  { q: "Can I try it without signing up?", a: "Yes. The agreement checker gives you the same review for one document, with nothing stored." },
];

export default function Page() {
  const free = PLANS.find((p) => p.id === "free")!;
  const pro = PLANS.find((p) => p.id === PRO.id)!;
  return (
    <>
      <JsonLd data={softwareAppLd(`${SITE.name} vendor files`, DESCRIPTION, "/vendor-files")} />
      <JsonLd data={faqLd(FAQS)} />
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Vendor files", path: "/vendor-files" }])} />

      <div className="relative overflow-hidden border-b border-line bg-paper-glow">
        <div className="bg-dotgrid">
          <Section className="grid items-center gap-12 py-16 lg:grid-cols-[1fr_1fr] lg:py-24">
            <div>
              <Pill tone="brand"><span className="h-1.5 w-1.5 rounded-full bg-signal" />Vendor files</Pill>
              <h1 className="mt-6 font-display text-[2.6rem] font-semibold leading-[1.05] tracking-tight text-ink sm:text-[3.6rem]">
                Know what every vendor contract says, <span className="text-brand-700">before it renews</span>.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">
                Drop in a contract, BAA or DPA. You get the renewal date, the last day to cancel and the clauses that are missing, each quoted from the page it came from. Then we remind you before anything renews.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/signup" className={btn("primary", "lg")}>Start free</Link>
                <Link href="/agreement-checker" className={btn("secondary", "lg")}>Check one agreement</Link>
              </div>
              <p className="mt-5 text-sm text-ink-faint">{LIMITS.freeVendors} vendors free. No card.</p>
            </div>

            <SampleReviewCard />
          </Section>
        </div>
      </div>

      <Section className="py-20 sm:py-24">
        <div className="max-w-2xl">
          <Eyebrow>How it works</Eyebrow>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Five minutes per vendor, then nothing to remember.</h2>
        </div>
        <ol className="mt-10 grid gap-5 md:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n} className="rounded-2xl border border-line bg-white p-6">
              <span className="font-display text-sm font-semibold text-brand-600">{s.n}</span>
              <p className="mt-3 font-semibold text-ink">{s.t}</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{s.d}</p>
            </li>
          ))}
        </ol>
      </Section>

      <div className="border-y border-line bg-white">
        <Section className="py-20 sm:py-24">
          <div className="max-w-2xl">
            <Eyebrow>The full review</Eyebrow>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">What you get for each document</h2>
            <p className="mt-3 text-lg text-ink-soft">Here is the whole review of Dropbox&apos;s DPA, unedited. Another run may word a finding differently, but every quote is checked against the document either way.</p>
          </div>
          <div className="mt-10">
            <Expandable label="Show the whole review">
              <ReviewReport review={sample.review} pageCount={sample.pageCount} unverifiedCount={sample.unverifiedCount} today={sample.reviewedOn} />
            </Expandable>
          </div>
        </Section>
      </div>

      <Section className="py-20 sm:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <Eyebrow>Pricing</Eyebrow>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Start free. Upgrade when the list grows.</h2>
        </div>
        <div className="mx-auto mt-10 grid max-w-3xl gap-5 md:grid-cols-2">
          {[free, pro].map((p) => {
            const featured = p.id === PRO.id;
            return (
              <div key={p.id} className={`flex flex-col rounded-2xl bg-white p-7 ${featured ? "border-2 border-brand-600" : "border border-line"}`}>
                <p className="font-display text-xl font-semibold text-ink">{p.name}</p>
                <p className="mt-2"><span className="font-display text-4xl font-semibold text-ink">${p.price}</span><span className="ml-1 text-sm text-ink-faint">/ {p.cadence}</span></p>
                <ul className="mt-5 flex-1 space-y-2 text-sm text-ink-soft">
                  {p.features.map((f) => <li key={f} className="flex gap-2"><span className="text-brand-600">✓</span>{f}</li>)}
                </ul>
                <Link href={p.href} className={`mt-6 ${btn(featured ? "primary" : "secondary")}`}>{p.cta}</Link>
              </div>
            );
          })}
        </div>
      </Section>

      <FaqSection faqs={FAQS} />
    </>
  );
}
