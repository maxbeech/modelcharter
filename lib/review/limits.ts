import "server-only";
import { createHash } from "node:crypto";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { LIMITS, isProPlan } from "@/lib/site";
import { ReviewError } from "./types";

// Every review costs a model call, so each one is counted before it runs. The
// public checker is limited per hashed IP and in total per day; a workspace is
// limited by plan. Counts live in review_requests, which only the service role
// can read or write. When the counter cannot be read the review is refused:
// an unmetered model endpoint on the open web is not a safe default.

type Admin = NonNullable<ReturnType<typeof createAdminSupabase>>;

function admin(): Admin {
  const a = createAdminSupabase();
  if (!a) throw new ReviewError("not_configured", "Document review is not switched on here yet.");
  return a;
}

/** One-way hash of the caller's IP, salted so the stored value is useless elsewhere. */
export function hashIp(ip: string): string {
  const salt = process.env.REVIEW_IP_SALT ?? process.env.CRON_SECRET ?? "modelcharter";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

/** The caller's IP from the proxy headers Helm7 sets. */
export function clientIp(headers: Headers): string {
  const fwd = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return fwd || headers.get("x-real-ip") || "unknown";
}

const requests = (a: Admin) => a.from("review_requests").select("id", { count: "exact", head: true });

async function counted(query: PromiseLike<{ count: number | null; error: unknown }>): Promise<number> {
  const { count, error } = await query;
  if (error) throw new ReviewError("reader_busy", "Could not check your review allowance. Try again shortly.");
  return count ?? 0;
}

const dayAgo = () => new Date(Date.now() - 86_400_000).toISOString();

/** Reserve one anonymous review for this IP, or refuse. */
export async function reservePublicReview(ipHash: string): Promise<string> {
  const a = admin();
  const since = dayAgo();
  const mine = await counted(requests(a).eq("ip_hash", ipHash).gte("created_at", since));
  if (mine >= LIMITS.publicReviewsPerDay) {
    throw new ReviewError("rate_limited", `That is ${LIMITS.publicReviewsPerDay} reviews today. Make a free account to keep going, or come back tomorrow.`);
  }
  const all = await counted(requests(a).not("ip_hash", "is", null).gte("created_at", since));
  if (all >= LIMITS.publicReviewsPerDayGlobal) {
    throw new ReviewError("rate_limited", "The free checker is at its limit for today. Make a free account to review in your workspace.");
  }
  return insertRequest(a, { ip_hash: ipHash });
}

export interface Allowance { used: number; limit: number; period: "total" | "month" }

/** How many workspace reviews the org has used against its plan's limit. */
export async function reviewAllowance(orgId: string, plan: string): Promise<Allowance> {
  const a = admin();
  if (isProPlan(plan)) {
    const start = new Date();
    const monthStart = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1)).toISOString();
    const used = await counted(requests(a).eq("org_id", orgId).gte("created_at", monthStart));
    return { used, limit: LIMITS.proReviewsPerMonth, period: "month" };
  }
  const used = await counted(requests(a).eq("org_id", orgId));
  return { used, limit: LIMITS.freeReviews, period: "total" };
}

/** Reserve one workspace review, or refuse with the reason the plan gives. */
export async function reserveOrgReview(orgId: string, plan: string): Promise<string> {
  const { used, limit, period } = await reviewAllowance(orgId, plan);
  if (used >= limit) {
    throw new ReviewError(
      "limit_reached",
      period === "total"
        ? `The free plan includes ${limit} reviews and you have used them. Pro includes ${LIMITS.proReviewsPerMonth} a month.`
        : `You have used this month's ${limit} reviews. They reset on the 1st.`,
    );
  }
  return insertRequest(admin(), { org_id: orgId });
}

async function insertRequest(a: Admin, row: { ip_hash?: string; org_id?: string }): Promise<string> {
  const { data, error } = await a.from("review_requests").insert(row).select("id").single();
  if (error || !data) throw new ReviewError("reader_busy", "Could not start the review. Try again shortly.");
  return String(data.id);
}

/**
 * A review that failed before the model read anything, or failed on our side,
 * does not use up an allowance. One the model did read (it was not an
 * agreement) still counts, because it cost a call.
 */
export function refundable(err: unknown): boolean {
  return err instanceof ReviewError && err.code !== "not_a_contract" && err.code !== "rate_limited" && err.code !== "limit_reached";
}

/** Give back a reserved review. Best effort: a failure here only costs the user one review. */
export async function releaseReview(id: string): Promise<void> {
  const a = createAdminSupabase();
  await a?.from("review_requests").delete().eq("id", id);
}
