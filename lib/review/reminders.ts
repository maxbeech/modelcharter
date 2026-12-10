// The reminder email: which agreements need a decision soon, and by when. Pure,
// so the wording is tested and the cron only fetches and sends.

import { formatDate, relativeDays } from "./format";
import { daysBetween } from "./deadlines";
import type { ReminderKind } from "./upcoming";

export interface ReminderItem {
  vendorId: string;
  vendorName: string;
  fileName: string;
  kind: ReminderKind;
  dueDate: string;
}

const WHAT: Record<ReminderKind, string> = {
  notice_30: "Last day to cancel before it renews",
  notice_7: "Last day to cancel before it renews",
  end_30: "Agreement ends",
  end_7: "Agreement ends",
};

export function reminderEmail(items: ReminderItem[], today: string, siteUrl: string): { subject: string; markdown: string } {
  const sorted = [...items].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const first = sorted[0];
  const soonest = daysBetween(today, first.dueDate);
  const subject = sorted.length === 1
    ? `${first.vendorName}: ${first.kind.startsWith("notice") ? "last day to cancel" : "agreement ends"} ${relativeDays(soonest)}`
    : `${sorted.length} vendor deadlines coming up, the first ${relativeDays(soonest)}`;
  const lines = [
    sorted.length === 1 ? "One of your vendor agreements needs a decision soon." : "Some of your vendor agreements need a decision soon.",
    "",
    ...sorted.map((i) => `- **${i.vendorName}** (${i.fileName}): ${WHAT[i.kind].toLowerCase()} on **${formatDate(i.dueDate)}**, ${relativeDays(daysBetween(today, i.dueDate))}. [Open the file](${siteUrl}/dashboard/vendors/${i.vendorId})`),
    "",
    "If you want to keep a vendor, there is nothing to do. If not, the notice terms quoted in the file tell you how to give notice.",
    "",
    "The dates come from the agreement as we read it. If one is wrong, correct it in the file and future reminders will follow it.",
  ];
  return { subject, markdown: lines.join("\n") };
}
