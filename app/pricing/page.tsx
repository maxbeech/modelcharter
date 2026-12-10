import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PLANS, KIT, PRO, LIMITS } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import { Section } from "@/components/ui";
import { PageHero, FaqSection } from "@/components/page";
import { CheckoutReturnTracker } from "@/components/CheckoutReturnTracker";
import { pageMeta, faqLd, breadcrumbLd } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Pricing: free agreement checker, Pro vendor files, HIPAA AI Kit",
  description: `Check agreements and keep ${LIMITS.freeVendors} vendor files free. Pro is $${PRO.price} a month for unlimited vendor files and reminders. The HIPAA AI Kit is $${KIT.price}, paid once.`,
  path: "/pricing",
  keywords: ["vendor management software pricing", "contract renewal tracking", "hipaa ai policy", "ai compliance software pricing"],
});

const FAQS = [
  { q: "What is free?", a: `The agreement checker, ${LIMITS.freeVendors} vendor files with ${LIMITS.freeReviews} document reviews between them, reminders, the AI tool facts and the policy generator. No card needed.` },
  { q: "What does Pro add?", a: `As many vendor files as you need, up to ${LIMITS.proReviewsPerMonth} reviews a month, and everything in the HIPAA AI Kit. Cancel any time from the billing page.` },
  { q: "Who is the kit for?", a: `Healthcare practices that only need an AI policy, staff sign-off and a printable record. It is $${KIT.price}, paid once, and Pro includes it.` },
  { q: "What if I cancel Pro?", a: "Your vendor files and documents stay. You go back to the free limits, so you can still read everything but cannot add past them." },
  { q: "I was on the old Team or Business plan.", a: "Nothing changes for you. Your plan keeps working as it did." },
];

export default function Page() {
  return (
    <>
      <Suspense fallback={null}>
        <CheckoutReturnTracker />
      </Suspense>
      <JsonLd data={faqLd(FAQS)} />
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Pricing", path: "/pricing" }])} />

      <PageHero center eyebrow="Pricing" title={`Free to start, $${PRO.price} a month when the list grows`} intro="Check agreements for free. Pay when you want every vendor on file and a reminder before each deadline." />

      <Section className="mx-auto grid max-w-6xl items-start gap-6 py-14 sm:py-16 md:grid-cols-3">
        {PLANS.map((p) => {
          const featured = "featured" in p && p.featured;
          return (
            <div key={p.id} className={`relative flex flex-col rounded-[1.3rem] bg-white p-7 ${featured ? "border-2 border-brand-600 shadow-[0_24px_60px_-32px_rgba(31,111,78,0.5)]" : "border border-line shadow-sm"}`}>
              {featured && <span className="absolute -top-3 left-7 rounded-full bg-brand-700 px-3 py-1 text-xs font-semibold text-white">Most complete</span>}
              <h2 className="font-display text-xl font-semibold text-ink">{p.name}</h2>
              <div className="mt-3"><span className="font-display text-4xl font-semibold tracking-tight text-ink">${p.price}</span><span className="ml-1 text-sm text-ink-faint">/ {p.cadence}</span></div>
              <p className="mt-2 text-sm text-ink-soft">{p.blurb}</p>
              <ul className="mt-6 flex-1 space-y-2.5 text-sm text-ink-soft">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2.5">
                    <span className="mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full bg-brand-100 text-brand-700">
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden><path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
              <Link href={p.href} className={`mt-7 rounded-full px-4 py-2.5 text-center text-sm font-semibold transition-colors ${featured ? "bg-brand-700 text-white shadow-sm hover:bg-brand-800" : "border border-line-strong text-ink hover:border-ink-faint hover:bg-paper"}`}>{p.cta}</Link>
            </div>
          );
        })}
      </Section>

      <FaqSection title="Pricing FAQ" faqs={FAQS} />
    </>
  );
}
