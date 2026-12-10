"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ensureOrg } from "@/lib/workspace";
import { createVendor, deleteDocument, deleteVendor, updateDocumentTerms, updateVendor } from "@/lib/vendors";
import { parseTermsEdit } from "@/lib/review/terms-edit";
import type { ActionResult } from "@/lib/analytics-events";

// Vendor-file actions. Each re-derives the org on the server; ids from the form
// are only ever used together with that org, and RLS checks membership again.

const str = (f: FormData, k: string) => String(f.get(k) ?? "");

export async function actionCreateVendor(formData: FormData): Promise<ActionResult & { id?: string }> {
  const org = await ensureOrg();
  if (!org) return { ok: false, reason: "no_workspace" };
  const result = await createVendor(org, { name: str(formData, "name"), website: str(formData, "website") });
  if (!result.ok) return { ok: false, reason: result.reason };
  revalidatePath("/dashboard/vendors");
  revalidatePath("/dashboard");
  return { ok: true, id: result.id };
}

export async function actionUpdateVendor(formData: FormData): Promise<ActionResult> {
  const org = await ensureOrg();
  if (!org) return { ok: false, reason: "no_workspace" };
  const id = str(formData, "id");
  const ok = await updateVendor(org.id, id, {
    name: str(formData, "name"),
    website: str(formData, "website"),
    status: str(formData, "status"),
    annual_cost: str(formData, "annual_cost"),
    owner: str(formData, "owner"),
    notes: str(formData, "notes"),
  });
  revalidatePath(`/dashboard/vendors/${id}`);
  revalidatePath("/dashboard/vendors");
  return ok ? { ok } : { ok, reason: "invalid" };
}

export async function actionDeleteVendor(formData: FormData): Promise<void> {
  const org = await ensureOrg();
  if (!org) return;
  await deleteVendor(org.id, str(formData, "id"));
  revalidatePath("/dashboard/vendors");
  revalidatePath("/dashboard");
  redirect("/dashboard/vendors");
}

export async function actionUpdateTerms(formData: FormData): Promise<ActionResult> {
  const org = await ensureOrg();
  if (!org) return { ok: false, reason: "no_workspace" };
  const terms = parseTermsEdit({
    effective_date: str(formData, "effective_date"),
    end_date: str(formData, "end_date"),
    auto_renews: str(formData, "auto_renews"),
    renewal_months: str(formData, "renewal_months"),
    notice_amount: str(formData, "notice_amount"),
    notice_unit: str(formData, "notice_unit"),
  });
  if (!terms) return { ok: false, reason: "invalid" };
  const ok = await updateDocumentTerms(org.id, str(formData, "document_id"), terms);
  revalidatePath(`/dashboard/vendors/${str(formData, "vendor_id")}`);
  revalidatePath("/dashboard/vendors");
  return ok ? { ok } : { ok, reason: "save_failed" };
}

export async function actionDeleteDocument(formData: FormData): Promise<void> {
  const org = await ensureOrg();
  if (!org) return;
  const vendorId = str(formData, "vendor_id");
  await deleteDocument(org.id, str(formData, "document_id"));
  revalidatePath(`/dashboard/vendors/${vendorId}`);
  revalidatePath("/dashboard/vendors");
  redirect(`/dashboard/vendors/${vendorId}`);
}
