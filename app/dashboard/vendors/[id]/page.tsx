import Link from "next/link";
import { notFound } from "next/navigation";
import { ensureOrg } from "@/lib/workspace";
import { getVendor, type VendorDocument } from "@/lib/vendors";
import { getTool } from "@/lib/ai-tools";
import { scoreTool } from "@/lib/risk";
import { todayIso } from "@/lib/review/deadlines";
import { dateSummary, formatDate } from "@/lib/review/format";
import { KIND_LABELS, type DocKind } from "@/lib/review/checklists";
import { RiskPill } from "@/components/ui";
import { ReviewReport } from "@/components/review/ReviewReport";
import { AgreementUploader } from "@/components/review/AgreementUploader";
import { TermsForm } from "@/components/vendors/TermsForm";
import { VendorDetails, STATUS_LABELS } from "@/components/vendors/VendorDetails";
import { actionDeleteDocument } from "../actions";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { cache } from "react";

// One fetch per request, shared by the title and the page.
const load = cache(async (id: string) => {
  const org = await ensureOrg();
  return org ? getVendor(org.id, id) : null;
});

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const found = await load((await params).id);
  return { title: found?.vendor.name ?? "Vendor" };
}

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export default async function VendorPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ doc?: string }> }) {
  const [{ id }, { doc: docParam }] = await Promise.all([params, searchParams]);
  const found = await load(id);
  if (!found) notFound();
  const { vendor, documents } = found;
  const today = todayIso();
  const selected = documents.find((d) => d.id === docParam) ?? documents[0] ?? null;
  const tool = vendor.tool_slug ? getTool(vendor.tool_slug) : undefined;
  const facts = [
    STATUS_LABELS[vendor.status] ?? vendor.status,
    vendor.owner && `Owner: ${vendor.owner}`,
    vendor.annual_cost != null && `${money.format(vendor.annual_cost)} a year`,
  ].filter(Boolean) as string[];

  return (
    <div className="space-y-8">
      <div>
        <Link href="/dashboard/vendors" className="text-sm font-medium text-ink-faint hover:text-ink">← All vendors</Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">{vendor.name}</h2>
            <p className="mt-1 text-sm text-ink-soft">
              {facts.join(" · ")}
              {vendor.website && <> · <a href={vendor.website} target="_blank" rel="noopener noreferrer" className="text-brand-700 hover:underline">{new URL(vendor.website).hostname.replace(/^www\./, "")}</a></>}
            </p>
            {vendor.notes && <p className="mt-2 max-w-2xl whitespace-pre-line text-sm text-ink-soft">{vendor.notes}</p>}
          </div>
          <VendorDetails vendor={vendor} />
        </div>
        {tool && (
          <Link href={`/tools/${tool.slug}`} className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 text-sm transition-colors hover:border-brand-300">
            <span className="text-ink-soft">We track how <span className="font-semibold text-ink">{tool.name}</span> handles your data: training, retention, BAA and certifications.</span>
            <span className="flex items-center gap-3"><RiskPill {...scoreTool(tool)} /><span className="font-medium text-brand-700">See the facts</span></span>
          </Link>
        )}
      </div>

      {documents.length > 1 && (
        <nav aria-label="Documents" className="flex flex-wrap gap-2">
          {documents.map((d) => (
            <Link key={d.id} href={`/dashboard/vendors/${vendor.id}?doc=${d.id}`} scroll={false}
              className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${d.id === selected?.id ? "bg-ink text-white" : "border border-line bg-white text-ink-soft hover:border-ink-faint"}`}>
              {d.file_name}
            </Link>
          ))}
        </nav>
      )}

      {selected && <DocumentView doc={selected} vendorId={vendor.id} today={today} />}

      <section aria-labelledby="add-doc-h">
        <h3 id="add-doc-h" className="text-sm font-semibold uppercase tracking-[0.14em] text-ink-faint">{documents.length ? "Add another agreement" : "Add the first agreement"}</h3>
        <p className="mt-1 text-sm text-ink-soft">The contract, order form, BAA or DPA. Each one gets its own review and reminders.</p>
        <div className="mt-4 max-w-3xl"><AgreementUploader mode="vendor" vendorId={vendor.id} /></div>
      </section>
    </div>
  );
}

function DocumentView({ doc, vendorId, today }: { doc: VendorDocument; vendorId: string; today: string }) {
  const header = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="truncate font-semibold text-ink">{doc.file_name}</p>
        <p className="text-xs text-ink-faint">
          {doc.kind ? KIND_LABELS[doc.kind as DocKind] ?? doc.kind : "Document"}
          {doc.reviewed_at && <> · Reviewed {formatDate(doc.reviewed_at.slice(0, 10))}</>}
        </p>
      </div>
      <div className="flex items-center gap-4 text-sm">
        {doc.storage_path && <a href={`/api/vendors/documents/${doc.id}/original`} target="_blank" rel="noopener" className="font-medium text-brand-700 hover:text-brand-900">Open original</a>}
        <form action={actionDeleteDocument}>
          <input type="hidden" name="vendor_id" value={vendorId} />
          <input type="hidden" name="document_id" value={doc.id} />
          <ConfirmSubmit message={`Remove ${doc.file_name} and its review? This cannot be undone.`} className="font-medium text-ink-faint hover:text-red-700">Remove</ConfirmSubmit>
        </form>
      </div>
    </div>
  );

  if (doc.review_status !== "done" || !doc.review) {
    return (
      <div className="rounded-2xl border border-line bg-white p-6">
        {header}
        <p className="mt-4 text-sm text-red-800">{doc.review_error ?? "This document has no review. Remove it and upload it again."}</p>
      </div>
    );
  }

  const dates = dateSummary(doc.review, today, doc);
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-line bg-white px-6 py-4">{header}</div>
      <ReviewReport
        review={doc.review}
        pageCount={doc.page_count}
        unverifiedCount={countUnverified(doc)}
        today={today}
        dates={dates}
        datesFooter={<TermsForm vendorId={vendorId} documentId={doc.id} terms={doc} confirmed={doc.terms_confirmed} />}
      />
    </div>
  );
}

function countUnverified(doc: VendorDocument): number {
  const r = doc.review!;
  const all = [...Object.values(r.terms), ...r.checks, ...r.flags];
  return all.filter((x) => x.quote && x.verified === false).length;
}
