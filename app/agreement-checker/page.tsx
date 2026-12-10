import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { FaqSection, PageHero } from "@/components/page";
import { Section, Eyebrow } from "@/components/ui";
import { AgreementUploader } from "@/components/review/AgreementUploader";
import { CHECKLISTS } from "@/lib/review/checklists";
import { GUIDES } from "@/lib/review/guides";
import { LIMITS, SITE } from "@/lib/site";
import { breadcrumbLd, faqLd, pageMeta, softwareAppLd } from "@/lib/seo";

// The free checker. The page is static; the review runs in /api/review.
export const revalidate = 604800;

const DESCRIPTION = "Upload a BAA, DPA or vendor contract and get the renewal date, notice deadline and missing clauses, each quoted with its page. Free, no account.";

export const metadata = pageMeta({
  title: "Free contract, BAA and DPA checker",
  description: DESCRIPTION,
  path: "/agreement-checker",
  keywords: ["contract review tool", "baa checker", "dpa checker", "auto renewal clause", "contract notice period", "ai contract review free"],
});

const FAQS = [
  { q: "What kinds of documents can it read?", a: "Business associate agreements, data processing agreements and ordinary vendor contracts: SaaS terms, order forms and master service agreements. It tells you if a document is something else." },
  { q: "How accurate is it?", a: "Every date and finding comes with the exact sentence from the document and its page. We check each quote against the file and tell you when one cannot be matched, so you can see where it came from." },
  { q: "Do you store my document?", a: "No. The free checker reads it once and discards it. If you start a vendor file, the original is kept privately in your workspace." },
  { q: "Can it read scanned PDFs?", a: "Not yet. It needs a PDF with real text. If yours is a scan, copy the text from it and paste that instead." },
  { q: "Is there a limit?", a: `${LIMITS.publicReviewsPerDay} checks a day without an account. A free account adds ${LIMITS.freeVendors} vendor files with ${LIMITS.freeReviews} reviews between them, and Pro covers up to ${LIMITS.proReviewsPerMonth} a month.` },
  { q: "Is this legal advice?", a: "No. It is a careful first read that shows you where to look. Ask your advisor about anything that matters." },
];

const FINDS = [
  { t: "The dates that cost money", d: "Start, end, renewal term and the last day to cancel, worked out from the actual clauses." },
  { t: "What is missing", d: `Checked against HIPAA for BAAs, GDPR Article 28 for DPAs, and ${CHECKLISTS.commercial.items.length} common terms for contracts.` },
  { t: "What to push back on", d: "Clauses that are unusual or one-sided, ranked so the important ones come first." },
];

export default function Page() {
  return (
    <>
      <JsonLd data={softwareAppLd("Agreement checker", DESCRIPTION, "/agreement-checker")} />
      <JsonLd data={faqLd(FAQS)} />
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Agreement checker", path: "/agreement-checker" }])} />

      <PageHero
        eyebrow="Free, no account"
        title="Know what you signed before it renews"
        intro="Drop in a vendor contract, BAA or DPA. You get the renewal date, the last day to cancel and the clauses that are missing or weak, each one quoted from the document with its page."
      >
        <div className="mt-10 max-w-3xl">
          <AgreementUploader mode="public" signupHref="/signup" />
        </div>
      </PageHero>

      <Section className="py-16 sm:py-20">
        <Eyebrow>What you get</Eyebrow>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {FINDS.map((f) => (
            <div key={f.t} className="rounded-2xl border border-line bg-white p-6">
              <p className="font-semibold text-ink">{f.t}</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{f.d}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {GUIDES.map((g) => (
            <Link key={g.slug} href={`/${g.slug}`} className="group rounded-2xl border border-line bg-paper p-6 transition-colors hover:border-brand-300 hover:bg-white">
              <p className="text-xs font-semibold tracking-wide text-brand-600">{g.checklist.basis}</p>
              <p className="mt-2 font-semibold text-ink">What a {g.checklist.name.toLowerCase()} must include</p>
              <p className="mt-1 text-sm text-ink-soft">The {g.checklist.items.length} requirements, and where vendor templates fall short. <span className="font-medium text-brand-700 group-hover:underline">Read the guide</span></p>
            </Link>
          ))}
        </div>
      </Section>

      <FaqSection faqs={FAQS} />

      <Section className="pb-20 pt-4 text-center text-sm text-ink-faint">
        Want every agreement in one place, with reminders? <Link href="/vendor-files" className="font-medium text-brand-700 hover:underline">See vendor files on {SITE.name}</Link>.
      </Section>
    </>
  );
}
