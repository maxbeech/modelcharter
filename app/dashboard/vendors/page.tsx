import Link from "next/link";
import { ensureOrg } from "@/lib/workspace";
import { listDocuments, listVendors } from "@/lib/vendors";
import { reviewAllowance } from "@/lib/review/limits";
import { todayIso } from "@/lib/review/deadlines";
import { upcoming } from "@/lib/review/upcoming";
import { formatDate, nextWhatLabel, relativeDays } from "@/lib/review/format";
import { LIMITS, isProPlan } from "@/lib/site";
import { AddVendorForm } from "@/components/vendors/AddVendorForm";
import { STATUS_LABELS } from "@/components/vendors/VendorDetails";
import { UpcomingList } from "@/components/vendors/UpcomingList";

export const metadata = { title: "Vendors" };

export default async function VendorsPage() {
  const org = await ensureOrg();
  if (!org) return null;
  const today = todayIso();
  const [vendors, docs, allowance] = await Promise.all([
    listVendors(org.id),
    listDocuments(org.id),
    reviewAllowance(org.id, org.plan).catch(() => null),
  ]);
  const names = new Map(vendors.map((v) => [v.id, v.name]));
  const soon = upcoming(docs, names, today, 120);
  // The next date per vendor, over any horizon, for the table.
  const nextByVendor = new Map<string, ReturnType<typeof upcoming>[number]>();
  for (const u of upcoming(docs, names, today, 36500)) if (!nextByVendor.has(u.vendorId)) nextByVendor.set(u.vendorId, u);
  const docCount = new Map<string, number>();
  for (const d of docs) docCount.set(d.vendor_id, (docCount.get(d.vendor_id) ?? 0) + 1);
  const pro = isProPlan(org.plan);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-ink">Vendors</h2>
          <p className="mt-1 text-sm text-ink-soft">One file per vendor, with each agreement read and its deadlines tracked.</p>
        </div>
        {allowance && (
          <p className="text-xs text-ink-faint">
            {allowance.used} of {allowance.limit} reviews used{allowance.period === "month" ? " this month" : ""}
            {!pro && <> · {vendors.length} of {LIMITS.freeVendors} vendors</>}
          </p>
        )}
      </div>

      <AddVendorForm atLimit={!pro && vendors.length >= LIMITS.freeVendors} />

      {soon.length > 0 && (
        <section aria-labelledby="soon-h">
          <h3 id="soon-h" className="text-sm font-semibold uppercase tracking-[0.14em] text-ink-faint">Coming up</h3>
          <div className="mt-3"><UpcomingList items={soon} /></div>
        </section>
      )}

      {vendors.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-white px-6 py-14 text-center">
          <p className="font-display text-xl font-semibold text-ink">Start with the vendor you pay most</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">Add it above, then drop in its contract. You will see when it renews and the last day to cancel, and we will email you before then.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <table className="w-full text-sm">
            <thead className="border-b border-line bg-paper/60 text-left text-xs font-medium text-ink-faint">
              <tr>
                <th className="px-5 py-3 font-medium">Vendor</th>
                <th className="hidden px-5 py-3 font-medium sm:table-cell">Status</th>
                <th className="hidden px-5 py-3 font-medium md:table-cell">Documents</th>
                <th className="px-5 py-3 font-medium">Next date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {vendors.map((v) => {
                const next = nextByVendor.get(v.id);
                const n = docCount.get(v.id) ?? 0;
                return (
                  <tr key={v.id} className="group transition-colors hover:bg-paper/50">
                    <td className="px-5 py-4">
                      <Link href={`/dashboard/vendors/${v.id}`} className="font-semibold text-ink group-hover:text-brand-700">{v.name}</Link>
                      {v.owner && <p className="text-xs text-ink-faint">{v.owner}</p>}
                    </td>
                    <td className="hidden px-5 py-4 text-ink-soft sm:table-cell">{STATUS_LABELS[v.status] ?? v.status}</td>
                    <td className="hidden px-5 py-4 text-ink-soft md:table-cell">{n === 0 ? <span className="text-ink-faint">None yet</span> : n}</td>
                    <td className="px-5 py-4">
                      {next ? (
                        <span className={next.days <= 30 ? "font-medium text-amber-800" : "text-ink-soft"}>
                          {nextWhatLabel(next.what)} {formatDate(next.date)} <span className="text-xs text-ink-faint">({relativeDays(next.days)})</span>
                        </span>
                      ) : <span className="text-ink-faint">{n === 0 ? "Add an agreement" : "No dates found"}</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
