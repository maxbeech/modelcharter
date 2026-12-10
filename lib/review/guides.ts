// The agreement guide pages (/business-associate-agreement and
// /data-processing-agreement). The checklist on each page comes from
// lib/review/checklists.ts, the same list the reviewer checks against, so the
// guide can never promise something the checker does not look for.

import type { Faq } from "@/components/page";
import { CHECKLISTS, type Checklist } from "./checklists";

export interface AgreementGuide {
  slug: string;
  checklist: Checklist;
  title: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  eyebrow: string;
  intro: string;
  /** Short paragraphs under "When you need one". */
  when: string[];
  /** Gaps that turn up again and again in real agreements. */
  gaps: { title: string; body: string }[];
  faqs: Faq[];
  /** Where the rule lives, for readers who want the source. */
  sourceUrl: string;
  sourceLabel: string;
}

export const GUIDES: AgreementGuide[] = [
  {
    slug: "business-associate-agreement",
    checklist: CHECKLISTS.baa,
    title: "Business associate agreement: what it must say, and a free checker",
    metaTitle: "Business associate agreement (BAA) checklist and free checker",
    metaDescription: "The 12 things HIPAA requires in a business associate agreement, the gaps vendors leave, and a free tool that checks any BAA against 45 CFR 164.504(e).",
    keywords: ["business associate agreement", "baa hipaa", "hipaa baa requirements", "business associate agreement checklist", "what is a baa"],
    eyebrow: "HIPAA",
    intro: "If a vendor handles protected health information for your practice, HIPAA says you need a signed business associate agreement before they touch it. Here is what the agreement has to contain, where vendor templates tend to fall short, and a checker that reads yours for you.",
    when: [
      "You need a BAA with any vendor that creates, receives, keeps or sends protected health information on your behalf. That covers AI scribes, transcription, cloud storage, email and texting services, billing companies and IT support with access to patient records.",
      "You do not need one with someone who only passes data through without storing it, like the postal service or an internet provider, or with another provider treating the same patient.",
      "Most large vendors offer their own BAA, usually only on a business or enterprise plan. The consumer version of the same product is normally not covered.",
    ],
    gaps: [
      { title: "Breach notice with no deadline", body: "HIPAA gives the vendor up to 60 days to report a breach, but you then have your own 60 days to notify patients. A BAA that says \"without unreasonable delay\" and nothing more leaves you guessing. Look for a fixed number of days, ideally 10 or fewer." },
      { title: "Return or destroy that never happens", body: "Many templates say the vendor will return or destroy data \"if feasible\" and stop there. Check that the protections carry on for anything they keep, and that someone has to confirm destruction in writing." },
      { title: "Covered on one plan only", body: "The BAA often applies to a named product or plan. If staff use a different tier, or a new feature the vendor bolted on, the agreement may not reach it." },
      { title: "Subcontractors left vague", body: "Your vendor's own vendors need to agree to the same restrictions. A BAA that just says they will \"take reasonable steps\" is weaker than one that requires a written agreement." },
    ],
    faqs: [
      { q: "Is a BAA the same as being HIPAA compliant?", a: "No. A BAA is one requirement. The vendor still has to protect the data, and you still have to use the service in a way that fits your own policies." },
      { q: "Can I use the vendor's BAA or do I need my own?", a: "Either is fine as long as it contains everything 164.504(e) requires. Small practices nearly always sign the vendor's version, which is why it is worth checking." },
      { q: "Does ChatGPT sign a BAA?", a: "OpenAI offers a BAA for its API and some business plans, not for free or Plus accounts. Our tool directory lists BAA status for every AI tool we track, with sources." },
      { q: "What happens if we don't have one?", a: "Sharing protected health information with a business associate without a BAA is a violation in its own right, separate from any breach. HHS has fined practices for exactly this." },
      { q: "Is the checker legal advice?", a: "No. It reads the agreement against the HIPAA requirements and quotes what it finds. Have your own advisor look at anything that matters." },
      { q: "Do you keep the document?", a: "Not in the free checker. It is read once and discarded. If you start a vendor file, the original is stored privately in your workspace so you can find it later." },
    ],
    sourceUrl: "https://www.ecfr.gov/current/title-45/subtitle-A/subchapter-C/part-164/subpart-E/section-164.504",
    sourceLabel: "45 CFR 164.504(e) on eCFR",
  },
  {
    slug: "data-processing-agreement",
    checklist: CHECKLISTS.dpa,
    title: "Data processing agreement: what GDPR requires, and a free checker",
    metaTitle: "Data processing agreement (DPA) checklist and free checker",
    metaDescription: "What GDPR Article 28 requires in a data processing agreement, the weak spots in vendor DPAs, and a free tool that checks any DPA clause by clause.",
    keywords: ["data processing agreement", "dpa gdpr", "gdpr data processing agreement", "article 28 gdpr", "dpa checklist"],
    eyebrow: "GDPR",
    intro: "When a vendor processes personal data for you, GDPR Article 28 says the arrangement has to be in a written contract with specific terms. Here is the list, the places vendor DPAs usually go soft, and a checker that reads yours against it.",
    when: [
      "You need a DPA with any processor that handles personal data on your instructions: your CRM, email platform, analytics, cloud storage, payroll, support desk and any AI tool you send customer or staff data to.",
      "It applies if you are in the EU or UK, or if you process data about people there. Plenty of US companies sign DPAs because their customers ask for them.",
      "Most SaaS vendors publish a standard DPA that applies automatically when you accept their terms. It is still yours to check.",
    ],
    gaps: [
      { title: "Deletion only if you ask in time", body: "Some DPAs only delete your data if an administrator requests it before the contract ends. Miss the window and the default may be to keep it. Look for deletion by default, with a set number of days." },
      { title: "Subprocessor changes you never hear about", body: "Article 28 lets you object to new subprocessors, but only if you are told. A DPA that just points to a web page, with the objection window starting when the page changes, makes that right hard to use." },
      { title: "Help that costs extra", body: "Assistance with data subject requests, impact assessments and audits is often limited to \"commercially reasonable efforts\" or billed separately. Know what you are getting before a regulator asks." },
      { title: "Audits by report only", body: "Many processors offer a SOC 2 or ISO report in place of an audit. That is often fine, but check whether you can ever look for yourself, and on what notice." },
    ],
    faqs: [
      { q: "Is a DPA required by law?", a: "Yes, under GDPR and UK GDPR whenever a processor handles personal data for you. Article 28(3) lists what it must contain." },
      { q: "Do I need a DPA with every SaaS tool?", a: "With every one that processes personal data on your behalf, which is most of them. A tool that only ever sees anonymous data does not need one." },
      { q: "What is the difference between a DPA and SCCs?", a: "The DPA covers how the processor handles the data. Standard contractual clauses cover transfers outside the EEA. Vendors usually attach the SCCs to the DPA." },
      { q: "Can I change a vendor's standard DPA?", a: "Large vendors rarely negotiate with small customers. The checker still helps: you will know what you are accepting and can record why it is acceptable." },
      { q: "Is the checker legal advice?", a: "No. It reads the agreement against Article 28 and quotes what it finds. Get advice on anything high-stakes." },
      { q: "Do you keep the document?", a: "Not in the free checker. If you start a vendor file, the original is kept privately in your workspace." },
    ],
    sourceUrl: "https://eur-lex.europa.eu/eli/reg/2016/679/oj",
    sourceLabel: "GDPR Article 28 on EUR-Lex",
  },
];

export const getGuide = (slug: string) => GUIDES.find((g) => g.slug === slug);
