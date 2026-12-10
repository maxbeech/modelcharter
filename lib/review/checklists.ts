// What a reviewed agreement is checked against, by document type. This is the
// single source for the review prompt, the result screen and the public guide
// pages (/business-associate-agreement, /data-processing-agreement), so the
// three can never disagree about what an agreement needs.
//
// BAA items follow 45 CFR 164.504(e)(2):
//   https://www.ecfr.gov/current/title-45/subtitle-A/subchapter-C/part-164/subpart-E/section-164.504
// DPA items follow GDPR Article 28(3):
//   https://eur-lex.europa.eu/eli/reg/2016/679/oj (Art. 28)
// Commercial items are not legal requirements. They are the terms that most
// often cost a small team money or leave its data stranded.

export type DocKind = "baa" | "dpa" | "commercial" | "other";

export interface CheckItem {
  id: string;
  /** Short label shown in the checklist. */
  label: string;
  /** What the clause has to do, in plain words. Also tells the model what to look for. */
  requirement: string;
  /** The rule it comes from, when there is one. */
  cite?: string;
}

export interface Checklist {
  kind: DocKind;
  name: string;
  short: string;
  /** Where the requirements come from. */
  basis: string;
  items: CheckItem[];
}

const BAA: Checklist = {
  kind: "baa",
  name: "Business associate agreement",
  short: "BAA",
  basis: "HIPAA, 45 CFR 164.504(e)",
  items: [
    { id: "baa_permitted_uses", label: "Permitted uses and disclosures", requirement: "Says what the business associate may and must do with protected health information, and does not let it use the information in a way the covered entity itself could not.", cite: "164.504(e)(2)(i)" },
    { id: "baa_no_other_use", label: "No other use", requirement: "The business associate will not use or disclose the information except as the agreement allows or the law requires.", cite: "164.504(e)(2)(ii)(A)" },
    { id: "baa_safeguards", label: "Safeguards and the Security Rule", requirement: "The business associate will use appropriate safeguards and comply with the HIPAA Security Rule for electronic protected health information.", cite: "164.504(e)(2)(ii)(B)" },
    { id: "baa_report_breaches", label: "Reporting, including breaches", requirement: "The business associate will report any use or disclosure the agreement does not allow, including breaches of unsecured protected health information and security incidents.", cite: "164.504(e)(2)(ii)(C)" },
    { id: "baa_subcontractors", label: "Subcontractors bound too", requirement: "Any subcontractor that handles the information agrees to the same restrictions and conditions.", cite: "164.504(e)(2)(ii)(D)" },
    { id: "baa_access", label: "Patient access", requirement: "The business associate will make the information available so patients can get access to it.", cite: "164.504(e)(2)(ii)(E)" },
    { id: "baa_amendment", label: "Amendment", requirement: "The business associate will make the information available for amendment and include any amendments.", cite: "164.504(e)(2)(ii)(F)" },
    { id: "baa_accounting", label: "Accounting of disclosures", requirement: "The business associate will make available what is needed to give a patient an accounting of disclosures.", cite: "164.504(e)(2)(ii)(G)" },
    { id: "baa_privacy_rule", label: "Privacy Rule where it acts for you", requirement: "Where the business associate carries out one of the covered entity's Privacy Rule obligations, it complies with the rule as the covered entity would.", cite: "164.504(e)(2)(ii)(H)" },
    { id: "baa_hhs_access", label: "Books open to HHS", requirement: "Internal practices, books and records are available to the Secretary of HHS to check compliance.", cite: "164.504(e)(2)(ii)(I)" },
    { id: "baa_return_destroy", label: "Return or destroy at the end", requirement: "At termination the business associate returns or destroys the information, or extends the protections to anything it cannot return or destroy.", cite: "164.504(e)(2)(ii)(J)" },
    { id: "baa_termination_right", label: "Right to terminate", requirement: "The covered entity may terminate the agreement if the business associate breaks a material term.", cite: "164.504(e)(2)(iii)" },
  ],
};

const DPA: Checklist = {
  kind: "dpa",
  name: "Data processing agreement",
  short: "DPA",
  basis: "GDPR Article 28(3)",
  items: [
    { id: "dpa_details", label: "Processing details", requirement: "Sets out the subject matter and duration, the nature and purpose of the processing, the types of personal data and the categories of data subjects.", cite: "Art. 28(3)" },
    { id: "dpa_instructions", label: "Only on your instructions", requirement: "The processor acts only on documented instructions from the controller, including for transfers outside the EEA.", cite: "Art. 28(3)(a)" },
    { id: "dpa_confidentiality", label: "Staff confidentiality", requirement: "People authorised to process the data are bound by confidentiality.", cite: "Art. 28(3)(b)" },
    { id: "dpa_security", label: "Security measures", requirement: "The processor takes the security measures required by Article 32.", cite: "Art. 28(3)(c)" },
    { id: "dpa_subprocessors", label: "Subprocessors", requirement: "The processor needs prior authorisation to use subprocessors, tells you about changes so you can object, and passes the same obligations down.", cite: "Art. 28(3)(d), 28(2), 28(4)" },
    { id: "dpa_data_subject_rights", label: "Help with data subject requests", requirement: "The processor helps the controller respond to people exercising their rights.", cite: "Art. 28(3)(e)" },
    { id: "dpa_assist_obligations", label: "Help with security, breaches and DPIAs", requirement: "The processor helps the controller meet its duties on security, breach notification, impact assessments and prior consultation.", cite: "Art. 28(3)(f)" },
    { id: "dpa_delete_return", label: "Delete or return at the end", requirement: "When the service ends the processor deletes or returns all personal data, at the controller's choice.", cite: "Art. 28(3)(g)" },
    { id: "dpa_audits", label: "Information and audits", requirement: "The processor provides the information needed to show compliance and allows audits and inspections.", cite: "Art. 28(3)(h)" },
  ],
};

const COMMERCIAL: Checklist = {
  kind: "commercial",
  name: "Commercial agreement",
  short: "Contract",
  basis: "Terms that most often cost a small team money or leave its data stranded",
  items: [
    { id: "com_term", label: "Term and renewal", requirement: "States how long the agreement runs and whether, and for how long, it renews." },
    { id: "com_notice", label: "Notice to cancel", requirement: "States how much notice is needed to stop a renewal, and how notice must be given." },
    { id: "com_price_change", label: "Price increases", requirement: "Limits how much and how often the vendor can raise the price, or requires notice before it does." },
    { id: "com_termination", label: "Termination for cause", requirement: "Lets you end the agreement if the vendor breaches it and fails to fix the breach." },
    { id: "com_liability", label: "Liability cap", requirement: "Caps each side's liability at a stated amount, and carves out data breaches or confidentiality from a low cap." },
    { id: "com_data_ownership", label: "Your data stays yours", requirement: "Confirms you own your data and the vendor uses it only to provide the service." },
    { id: "com_ai_training", label: "No training on your data", requirement: "Says whether the vendor may use your data or content to train or improve AI models, and how to opt out." },
    { id: "com_data_exit", label: "Data export and deletion", requirement: "Lets you export your data when the agreement ends and requires the vendor to delete it afterwards." },
    { id: "com_breach_notice", label: "Breach notice", requirement: "Requires the vendor to tell you about a security breach affecting your data within a stated time." },
    { id: "com_subprocessors", label: "Subprocessor changes", requirement: "Requires notice before the vendor adds new subprocessors that will handle your data." },
    { id: "com_governing_law", label: "Governing law", requirement: "States which law governs the agreement and where disputes are heard." },
  ],
};

export const CHECKLISTS: Record<Exclude<DocKind, "other">, Checklist> = { baa: BAA, dpa: DPA, commercial: COMMERCIAL };

export const DOC_KINDS: DocKind[] = ["baa", "dpa", "commercial", "other"];

export const KIND_LABELS: Record<DocKind, string> = {
  baa: "Business associate agreement",
  dpa: "Data processing agreement",
  commercial: "Commercial agreement",
  other: "Other document",
};

export function checklistFor(kind: DocKind): Checklist | null {
  return kind === "other" ? null : CHECKLISTS[kind];
}

/** Every check id the model may answer, across all types. */
export const ALL_CHECK_IDS: string[] = Object.values(CHECKLISTS).flatMap((c) => c.items.map((i) => i.id));

export function checkItem(id: string): CheckItem | undefined {
  for (const c of Object.values(CHECKLISTS)) {
    const hit = c.items.find((i) => i.id === id);
    if (hit) return hit;
  }
  return undefined;
}
