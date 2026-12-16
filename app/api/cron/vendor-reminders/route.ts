import { NextResponse } from "next/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { captureServerError } from "@/lib/observability";
import { checkCronAuth } from "@/lib/cron-auth";
import { emailEnabled, sendEmail } from "@/lib/threadcamp-mail";
import { todayIso } from "@/lib/review/deadlines";
import { reminderDue, type DocTerms, type ReminderKind } from "@/lib/review/upcoming";
import { reminderEmail, type ReminderItem } from "@/lib/review/reminders";
import type { Review } from "@/lib/review/types";
import { SITE } from "@/lib/site";

// Daily cron: find agreements whose notice deadline or end date is 30 or 7
// days out, record each reminder once (unique per document, kind and date),
// and email the workspace's members. A reminder that could not be emailed
// stays unsent and is retried tomorrow while its date is still ahead. Without
// mail configured the reminders are still recorded and the dashboard shows
// the same dates; the response says mail is off rather than pretending.

export const dynamic = "force-dynamic";

type DocRow = DocTerms & { id: string; org_id: string; vendor_id: string; file_name: string; review: Review | null; vendors: { name: string } | null };

export async function GET(request: Request) {
  const auth = checkCronAuth(request.headers.get("authorization"), process.env.CRON_SECRET);
  if (auth === "unconfigured") return NextResponse.json({ ok: false, reason: "unconfigured" }, { status: 503 });
  if (auth === "unauthorized") return NextResponse.json({ ok: false, reason: "unauthorized" }, { status: 401 });
  const admin = createAdminSupabase();
  if (!admin) return NextResponse.json({ ok: false, reason: "no service role key" }, { status: 503 });

  const today = todayIso();
  const { data: docs, error } = await admin
    .from("vendor_documents")
    .select("id, org_id, vendor_id, file_name, review, effective_date, end_date, auto_renews, renewal_months, notice_amount, notice_unit, vendors(name)")
    .eq("review_status", "done")
    .returns<DocRow[]>();
  if (error) {
    captureServerError(error, { scope: "cron-vendor-reminders", stage: "read_documents", code: error.code });
    return NextResponse.json({ ok: false, reason: "read_failed" }, { status: 500 });
  }

  const due = (docs ?? []).flatMap((d) => {
    const r = reminderDue(d, d.review, today);
    return r ? [{ org_id: d.org_id, document_id: d.id, kind: r.kind, due_date: r.dueDate }] : [];
  });
  if (due.length) {
    const { error: insErr } = await admin.from("vendor_reminders").upsert(due, { onConflict: "document_id,kind,due_date", ignoreDuplicates: true });
    if (insErr) captureServerError(insErr, { scope: "cron-vendor-reminders", stage: "record", code: insErr.code });
  }

  if (!emailEnabled()) return NextResponse.json({ ok: true, recorded: due.length, emailed: 0, mail: "not_configured" });

  const { data: pending } = await admin.from("vendor_reminders").select("id, org_id, document_id, kind, due_date").eq("emailed", false).gte("due_date", today);
  const byDoc = new Map((docs ?? []).map((d) => [d.id, d]));
  const byOrg = new Map<string, { ids: string[]; items: ReminderItem[] }>();
  for (const p of pending ?? []) {
    const d = byDoc.get(p.document_id as string);
    if (!d) continue;
    const g = byOrg.get(p.org_id as string) ?? { ids: [], items: [] };
    g.ids.push(p.id as string);
    g.items.push({ vendorId: d.vendor_id, vendorName: d.vendors?.name ?? "A vendor", fileName: d.file_name, kind: p.kind as ReminderKind, dueDate: p.due_date as string });
    byOrg.set(p.org_id as string, g);
  }

  let emailed = 0;
  let failed = 0;
  for (const [orgId, group] of byOrg) {
    const to = await memberEmails(admin, orgId);
    if (!to.length) continue;
    const { subject, markdown } = reminderEmail(group.items, today, SITE.url);
    const res = await sendEmail({ to, subject, markdown, clientId: `vendor-reminders:${orgId}:${today}` });
    // A 2xx can still be a message held for approval or dropped on a test key: neither is delivered.
    if (res.sent && ["pending_approval", "test"].includes(res.status)) {
      failed += group.items.length;
      captureServerError(new Error("reminder email not delivered"), { scope: "cron-vendor-reminders", stage: "send", orgId, status: res.status });
      continue;
    }
    if (res.sent) {
      emailed += group.items.length;
      await admin.from("vendor_reminders").update({ emailed: true }).in("id", group.ids);
    } else {
      failed += group.items.length;
      captureServerError(new Error("reminder email not sent"), { scope: "cron-vendor-reminders", stage: "send", orgId, reason: res.reason });
    }
  }
  return NextResponse.json({ ok: true, recorded: due.length, emailed, failed });
}

async function memberEmails(admin: NonNullable<ReturnType<typeof createAdminSupabase>>, orgId: string): Promise<string[]> {
  const { data: members } = await admin.from("org_members").select("user_id").eq("org_id", orgId);
  const emails: string[] = [];
  for (const m of members ?? []) {
    const { data } = await admin.auth.admin.getUserById(m.user_id as string);
    if (data.user?.email) emails.push(data.user.email);
  }
  return emails;
}
