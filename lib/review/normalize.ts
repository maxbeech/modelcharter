// Turn the model's JSON into a Review, or refuse. Values that fail validation
// are dropped to null rather than repaired: a cleaned-up wrong date is worse
// than an honest blank. Pure, so it is unit tested without a model.

import { checklistFor, DOC_KINDS, type DocKind } from "./checklists";
import { isIsoDate } from "./deadlines";
import { ReviewError, type Cited, type Review, type ReviewCheck, type ReviewFlag, type NoticeUnit } from "./types";

type Raw = Record<string, unknown>;

const str = (v: unknown, max = 2000): string | null => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const page = (v: unknown): number | null => (typeof v === "number" && Number.isInteger(v) && v > 0 ? v : null);
const asObj = (v: unknown): Raw => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {});

function cited<T>(raw: unknown, accept: (v: unknown) => T | null): Cited<T> {
  const o = asObj(raw);
  const value = accept(o.value);
  return { value, quote: str(o.quote, 600), page: page(o.page) };
}

const isoOrNull = (v: unknown) => (isIsoDate(v) ? v : null);
const monthsOrNull = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 120 ? v : null);
const boolOrNull = (v: unknown) => (typeof v === "boolean" ? v : null);
const textOrNull = (v: unknown) => str(v, 300);
const UNITS: NoticeUnit[] = ["days", "business_days", "months"];
function noticeOrNull(v: unknown): { amount: number; unit: NoticeUnit } | null {
  const o = asObj(v);
  const unit = UNITS.find((u) => u === o.unit);
  const amount = typeof o.amount === "number" && Number.isInteger(o.amount) ? o.amount : null;
  if (!unit || amount === null || amount < 0) return null;
  if ((unit === "months" && amount > 24) || (unit !== "months" && amount > 730)) return null;
  return { amount, unit };
}

const STATUSES = new Set(["present", "weak", "missing"]);
const SEVERITIES = new Set(["high", "medium", "low"]);

export function normalizeReview(input: unknown): Review {
  const raw = asObj(input);
  if (raw.is_agreement === false) {
    throw new ReviewError("not_a_contract", "This does not look like an agreement. Upload a contract, order form, BAA or DPA.");
  }
  const kind: DocKind = DOC_KINDS.find((k) => k === raw.kind) ?? "other";
  const t = asObj(raw.terms);

  const allowed = new Set(checklistFor(kind)?.items.map((i) => i.id) ?? []);
  const seen = new Set<string>();
  const checks: ReviewCheck[] = [];
  for (const c of Array.isArray(raw.checks) ? raw.checks : []) {
    const o = asObj(c);
    const id = typeof o.id === "string" ? o.id : "";
    if (!allowed.has(id) || seen.has(id) || !STATUSES.has(o.status as string)) continue;
    seen.add(id);
    const status = o.status as ReviewCheck["status"];
    checks.push({ id, status, note: str(o.note, 400) ?? "", quote: status === "missing" ? null : str(o.quote, 600), page: status === "missing" ? null : page(o.page) });
  }

  const flags: ReviewFlag[] = [];
  for (const f of Array.isArray(raw.flags) ? raw.flags : []) {
    const o = asObj(f);
    const title = str(o.title, 140);
    if (!title || !SEVERITIES.has(o.severity as string)) continue;
    flags.push({ severity: o.severity as ReviewFlag["severity"], title, detail: str(o.detail, 600) ?? "", quote: str(o.quote, 600), page: page(o.page) });
    if (flags.length === 8) break;
  }
  const order = { high: 0, medium: 1, low: 2 };
  flags.sort((a, b) => order[a.severity] - order[b.severity]);

  return {
    kind,
    title: str(raw.title, 200),
    vendor_name: str(raw.vendor_name, 120),
    customer_name: str(raw.customer_name, 120),
    summary: str(raw.summary, 800) ?? "",
    terms: {
      effective_date: cited(t.effective_date, isoOrNull),
      initial_term_months: cited(t.initial_term_months, monthsOrNull),
      end_date: cited(t.end_date, isoOrNull),
      auto_renews: cited(t.auto_renews, boolOrNull),
      renewal_term_months: cited(t.renewal_term_months, monthsOrNull),
      notice: cited(t.notice, noticeOrNull),
      fees: cited(t.fees, textOrNull),
      price_increase: cited(t.price_increase, textOrNull),
      governing_law: cited(t.governing_law, textOrNull),
    },
    checks,
    flags,
  };
}
