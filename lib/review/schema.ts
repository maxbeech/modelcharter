// The strict JSON schema the model must answer in, and the prompt that asks for
// it. Built from lib/review/checklists.ts so the check ids are always the ones
// the result screen knows how to show.
// Structured outputs: https://openrouter.ai/docs/features/structured-outputs

import { ALL_CHECK_IDS, CHECKLISTS, DOC_KINDS } from "./checklists";

// The Claude API compiles at most 16 union-typed fields per schema, so a
// missing quote is "" and a missing page is 0 rather than null. Only values
// that are genuinely absent-or-present (the terms, the names) are nullable.
// lib/review/normalize.ts turns "" and 0 back into null.
const nullable = (type: string) => ({ type: [type, "null"] });
const cite = { quote: { type: "string" }, page: { type: "integer" } };

function term(value: Record<string, unknown>) {
  return {
    type: "object",
    additionalProperties: false,
    required: ["value", "quote", "page"],
    properties: { value, ...cite },
  };
}

export const REVIEW_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: ["is_agreement", "kind", "title", "vendor_name", "customer_name", "summary", "terms", "checks", "flags"],
  properties: {
    is_agreement: { type: "boolean" },
    kind: { type: "string", enum: DOC_KINDS },
    title: nullable("string"),
    vendor_name: nullable("string"),
    customer_name: nullable("string"),
    summary: { type: "string" },
    terms: {
      type: "object",
      additionalProperties: false,
      required: ["effective_date", "initial_term_months", "end_date", "auto_renews", "renewal_term_months", "notice", "fees", "price_increase", "governing_law"],
      properties: {
        effective_date: term(nullable("string")),
        initial_term_months: term(nullable("integer")),
        end_date: term(nullable("string")),
        auto_renews: term(nullable("boolean")),
        renewal_term_months: term(nullable("integer")),
        notice: term({
          type: ["object", "null"],
          additionalProperties: false,
          required: ["amount", "unit"],
          properties: { amount: { type: "integer" }, unit: { type: "string", enum: ["days", "business_days", "months"] } },
        }),
        fees: term(nullable("string")),
        price_increase: term(nullable("string")),
        governing_law: term(nullable("string")),
      },
    },
    checks: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "status", "note", "quote", "page"],
        properties: {
          id: { type: "string", enum: ALL_CHECK_IDS },
          status: { type: "string", enum: ["present", "weak", "missing"] },
          note: { type: "string" },
          ...cite,
        },
      },
    },
    flags: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["severity", "title", "detail", "quote", "page"],
        properties: {
          severity: { type: "string", enum: ["high", "medium", "low"] },
          title: { type: "string" },
          detail: { type: "string" },
          ...cite,
        },
      },
    },
  },
};

function checklistBlock(): string {
  return Object.values(CHECKLISTS)
    .map((c) => `${c.short} (${c.kind}), based on ${c.basis}:\n` + c.items.map((i) => `- ${i.id}: ${i.requirement}`).join("\n"))
    .join("\n\n");
}

export const REVIEW_SYSTEM = `You review agreements for small teams that have no lawyer on staff. You read the document and report what it says, with the exact words and page for every finding. You never guess.

The document arrives as text with [PAGE N] markers. Rules:

1. is_agreement: false if this is not an agreement, terms of service, order form, BAA or DPA (for example an invoice, a marketing page or a blank template with no terms). When false, return empty checks and flags and null terms.
2. kind: "baa" for a HIPAA business associate agreement, "dpa" for a data processing agreement or GDPR addendum, "commercial" for an MSA, SaaS terms, subscription agreement or order form, "other" for any other agreement. A commercial agreement with a DPA attached is "commercial"; report the DPA problems as flags.
3. Every quote must be copied character for character from the document, 4 to 40 words, with the page number from the [PAGE N] marker it sits under. Never paraphrase inside a quote. If you cannot quote it, quote is "" and page is 0.
4. terms: dates as YYYY-MM-DD, only when the document states the date. Never work out a date yourself: if the agreement says "12 months from the Effective Date", report initial_term_months = 12 and leave end_date null. notice is the notice needed to stop a renewal or to terminate at the end of a term. Use null for anything the document does not state. Fees, price increase and governing law are short plain summaries in your own words, still with a supporting quote.
5. checks: answer every item in the checklist for the kind you chose, and only those. present means the clause clearly does the job. weak means it is there but narrower, vaguer or easier for the vendor than the requirement. missing means you could not find it; quote is "" and page is 0. note is one plain sentence a non-lawyer understands.
6. flags: up to 8 things a careful reader would want to know before signing or renewing, most serious first. Examples: auto-renewal with a long notice period, unlimited price increases, a liability cap below fees paid, the vendor training AI on customer data, no breach notice deadline, the vendor may change terms by posting them online. Do not repeat a missing checklist item as a flag unless it is serious.
7. summary: two plain sentences on what this agreement is and the one thing most worth knowing.
8. Write like a careful colleague, not a lawyer. No em dashes. Do not give legal advice or tell the reader to consult a lawyer.

Checklists:

${checklistBlock()}`;
