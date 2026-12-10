import "server-only";

// Server-side data access for vendor files. Reads and edits run as the
// signed-in user, so RLS scopes them to the user's org. Creating a vendor and
// storing a reviewed document run with the service role, because both enforce
// a plan limit the database cannot see (lib/review/limits.ts). The org id is
// always derived on the server.

import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { captureServerError } from "@/lib/observability";
import { TOOLS } from "@/lib/ai-tools";
import { LIMITS, isProPlan } from "@/lib/site";
import { refundable, releaseReview, reserveOrgReview } from "@/lib/review/limits";
import { reviewDocument } from "@/lib/review/engine";
import { termsFromReview, type DocTerms } from "@/lib/review/upcoming";
import { ReviewError, type Review } from "@/lib/review/types";
import type { Org } from "@/lib/workspace";

export const VENDOR_STATUSES = ["evaluating", "active", "offboarding", "ended"] as const;
export type VendorStatus = (typeof VENDOR_STATUSES)[number];

export interface Vendor {
  id: string;
  name: string;
  website: string | null;
  tool_slug: string | null;
  status: VendorStatus;
  annual_cost: number | null;
  owner: string | null;
  notes: string | null;
  created_at: string;
}

export interface VendorDocument extends DocTerms {
  id: string;
  vendor_id: string;
  file_name: string;
  storage_path: string | null;
  page_count: number | null;
  kind: string | null;
  review_status: "pending" | "done" | "failed";
  review_error: string | null;
  review: Review | null;
  review_model: string | null;
  reviewed_at: string | null;
  terms_confirmed: boolean;
  created_at: string;
}

const VENDOR_COLS = "id, name, website, tool_slug, status, annual_cost, owner, notes, created_at";
const DOC_COLS = "id, vendor_id, file_name, storage_path, page_count, kind, review_status, review_error, review, review_model, reviewed_at, effective_date, end_date, auto_renews, renewal_months, notice_amount, notice_unit, terms_confirmed, created_at";
const BUCKET = "vendor-docs";

/** The directory entry a vendor matches by exact name or slug, if any. */
export function matchTool(name: string): string | null {
  const n = name.trim().toLowerCase();
  return TOOLS.find((t) => t.name.toLowerCase() === n || t.slug === n)?.slug ?? null;
}

export async function listVendors(orgId: string): Promise<Vendor[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.from("vendors").select(VENDOR_COLS).eq("org_id", orgId).order("name");
  if (error) captureServerError(error, { scope: "vendors", stage: "list", orgId, code: error.code });
  return (data as Vendor[]) ?? [];
}

export async function listDocuments(orgId: string): Promise<VendorDocument[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.from("vendor_documents").select(DOC_COLS).eq("org_id", orgId).order("created_at", { ascending: false });
  if (error) captureServerError(error, { scope: "vendors", stage: "list_documents", orgId, code: error.code });
  return (data as VendorDocument[]) ?? [];
}

export async function getVendor(orgId: string, id: string): Promise<{ vendor: Vendor; documents: VendorDocument[] } | null> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const supabase = await createServerSupabase();
  const { data: vendor } = await supabase.from("vendors").select(VENDOR_COLS).eq("org_id", orgId).eq("id", id).maybeSingle();
  if (!vendor) return null;
  const { data: documents } = await supabase.from("vendor_documents").select(DOC_COLS).eq("vendor_id", id).order("created_at", { ascending: false });
  return { vendor: vendor as Vendor, documents: (documents as VendorDocument[]) ?? [] };
}

export type CreateVendorResult = { ok: true; id: string } | { ok: false; reason: "limit_reached" | "invalid" | "save_failed" };

export async function createVendor(org: Org, input: { name: string; website?: string | null }): Promise<CreateVendorResult> {
  const name = input.name.trim().slice(0, 120);
  if (!name) return { ok: false, reason: "invalid" };
  const admin = createAdminSupabase();
  if (!admin) return { ok: false, reason: "save_failed" };
  if (!isProPlan(org.plan)) {
    const { count, error } = await admin.from("vendors").select("id", { count: "exact", head: true }).eq("org_id", org.id);
    if (error) return { ok: false, reason: "save_failed" };
    if ((count ?? 0) >= LIMITS.freeVendors) return { ok: false, reason: "limit_reached" };
  }
  const website = cleanUrl(input.website);
  const { data, error } = await admin.from("vendors")
    .insert({ org_id: org.id, name, website, tool_slug: matchTool(name) })
    .select("id").single();
  if (error || !data) {
    captureServerError(error, { scope: "vendors", stage: "create", orgId: org.id, code: error?.code });
    return { ok: false, reason: "save_failed" };
  }
  return { ok: true, id: data.id as string };
}

function cleanUrl(raw: string | null | undefined): string | null {
  const t = raw?.trim();
  if (!t) return null;
  const withScheme = /^https?:\/\//i.test(t) ? t : `https://${t}`;
  try {
    const u = new URL(withScheme);
    return u.hostname.includes(".") ? u.toString().slice(0, 300) : null;
  } catch {
    return null;
  }
}

export interface VendorEdit { name?: string; website?: string | null; status?: string; annual_cost?: string | null; owner?: string | null; notes?: string | null }

export async function updateVendor(orgId: string, id: string, edit: VendorEdit): Promise<boolean> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (edit.name !== undefined) {
    const name = edit.name.trim().slice(0, 120);
    if (!name) return false;
    patch.name = name;
    patch.tool_slug = matchTool(name);
  }
  if (edit.website !== undefined) patch.website = cleanUrl(edit.website);
  if (edit.status !== undefined) {
    if (!(VENDOR_STATUSES as readonly string[]).includes(edit.status)) return false;
    patch.status = edit.status;
  }
  if (edit.annual_cost !== undefined) {
    const raw = edit.annual_cost?.replace(/[$,\s]/g, "") ?? "";
    const n = raw === "" ? null : Number(raw);
    if (n !== null && (!Number.isFinite(n) || n < 0 || n > 1e10)) return false;
    patch.annual_cost = n;
  }
  if (edit.owner !== undefined) patch.owner = edit.owner?.trim().slice(0, 120) || null;
  if (edit.notes !== undefined) patch.notes = edit.notes?.trim().slice(0, 4000) || null;
  const supabase = await createServerSupabase();
  const { error } = await supabase.from("vendors").update(patch).eq("org_id", orgId).eq("id", id);
  if (error) captureServerError(error, { scope: "vendors", stage: "update", orgId, code: error.code });
  return !error;
}

export async function deleteVendor(orgId: string, id: string): Promise<boolean> {
  const supabase = await createServerSupabase();
  const { data: docs } = await supabase.from("vendor_documents").select("storage_path").eq("vendor_id", id).eq("org_id", orgId);
  const { error } = await supabase.from("vendors").delete().eq("org_id", orgId).eq("id", id);
  if (error) {
    captureServerError(error, { scope: "vendors", stage: "delete", orgId, code: error.code });
    return false;
  }
  await removeFiles((docs ?? []).map((d) => d.storage_path as string | null));
  return true;
}

async function removeFiles(paths: (string | null)[]): Promise<void> {
  const keep = paths.filter((p): p is string => Boolean(p));
  if (!keep.length) return;
  const admin = createAdminSupabase();
  const { error } = (await admin?.storage.from(BUCKET).remove(keep)) ?? { error: null };
  if (error) captureServerError(error, { scope: "vendors", stage: "remove_files", count: keep.length });
}

/**
 * Review a document and file it under a vendor. The usage allowance is
 * reserved before the model runs, the original is stored privately under the
 * org's folder, and the row is written with the terms the review found.
 * Throws ReviewError with a reason the caller can show.
 */
export async function addDocument(org: Org, vendorId: string, input: { bytes?: Uint8Array; text?: string; fileName: string }): Promise<string> {
  const admin = createAdminSupabase();
  if (!admin) throw new ReviewError("not_configured", "Document review is not switched on here yet.");
  const supabase = await createServerSupabase();
  const { data: vendor } = await supabase.from("vendors").select("id").eq("org_id", org.id).eq("id", vendorId).maybeSingle();
  if (!vendor) throw new ReviewError("empty", "That vendor no longer exists.");

  const reservation = await reserveOrgReview(org.id, org.plan);
  const result = await reviewDocument({ bytes: input.bytes, text: input.text }).catch(async (err) => {
    if (refundable(err)) await releaseReview(reservation);
    throw err;
  });

  const id = crypto.randomUUID();
  let storagePath: string | null = null;
  if (input.bytes) {
    storagePath = `${org.id}/${id}.pdf`;
    const { error } = await admin.storage.from(BUCKET).upload(storagePath, input.bytes, { contentType: "application/pdf", upsert: false });
    if (error) {
      // The review is still worth keeping; the row says the original was not stored.
      captureServerError(error, { scope: "vendors", stage: "store_original", orgId: org.id });
      storagePath = null;
    }
  }

  const fileName = input.fileName.trim().slice(0, 200) || "Pasted agreement";
  const { error } = await admin.from("vendor_documents").insert({
    id,
    org_id: org.id,
    vendor_id: vendorId,
    file_name: fileName,
    storage_path: storagePath,
    page_count: result.pageCount,
    kind: result.review.kind,
    review_status: "done",
    review: result.review,
    review_model: result.model,
    reviewed_at: new Date().toISOString(),
    ...termsFromReview(result.review),
  });
  if (error) {
    captureServerError(error, { scope: "vendors", stage: "save_document", orgId: org.id, code: error.code });
    await removeFiles([storagePath]);
    throw new ReviewError("reader_failed", "The review finished but could not be saved. Try again.");
  }
  return id;
}

export async function updateDocumentTerms(orgId: string, docId: string, terms: DocTerms): Promise<boolean> {
  const supabase = await createServerSupabase();
  const { error } = await supabase.from("vendor_documents").update({ ...terms, terms_confirmed: true }).eq("org_id", orgId).eq("id", docId);
  if (error) captureServerError(error, { scope: "vendors", stage: "update_terms", orgId, code: error.code });
  return !error;
}

export async function deleteDocument(orgId: string, docId: string): Promise<boolean> {
  const supabase = await createServerSupabase();
  const { data: doc } = await supabase.from("vendor_documents").select("storage_path").eq("org_id", orgId).eq("id", docId).maybeSingle();
  if (!doc) return false;
  const { error } = await supabase.from("vendor_documents").delete().eq("org_id", orgId).eq("id", docId);
  if (error) {
    captureServerError(error, { scope: "vendors", stage: "delete_document", orgId, code: error.code });
    return false;
  }
  await removeFiles([doc.storage_path as string | null]);
  return true;
}

/** A short-lived link to the stored original, checked against the member's org by storage RLS. */
export async function originalUrl(storagePath: string): Promise<string | null> {
  const supabase = await createServerSupabase();
  const { data } = await supabase.storage.from(BUCKET).createSignedUrl(storagePath, 300);
  return data?.signedUrl ?? null;
}
