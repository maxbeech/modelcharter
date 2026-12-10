import Link from "next/link";
import { formatDate, nextWhatLabel, relativeDays } from "@/lib/review/format";
import type { Upcoming } from "@/lib/review/upcoming";

// Deadlines coming up, soonest first. Shared by the vendor list and the overview.
export function UpcomingList({ items }: { items: Upcoming[] }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
      {items.map((u) => {
        const urgent = u.days <= 7;
        const close = u.days <= 30;
        return (
          <li key={`${u.documentId}-${u.what}`}>
            <Link href={`/dashboard/vendors/${u.vendorId}?doc=${u.documentId}`} className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-paper/50">
              <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-center leading-none ${urgent ? "bg-red-50 text-red-800" : close ? "bg-amber-50 text-amber-800" : "bg-paper text-ink-soft"}`}>
                <span>
                  <span className="block font-display text-base font-semibold">{u.days}</span>
                  <span className="block text-[10px] font-medium">{u.days === 1 ? "day" : "days"}</span>
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-ink">{u.vendorName}</span>
                <span className="block truncate text-xs text-ink-faint">{u.fileName}</span>
              </span>
              <span className="text-right text-sm">
                <span className="block font-medium text-ink">{nextWhatLabel(u.what)}</span>
                <span className="block text-xs text-ink-faint">{formatDate(u.date)} · {relativeDays(u.days)}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
