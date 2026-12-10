import type Stripe from "stripe";

const PAID_SUBSCRIPTION_STATUSES = new Set(["active", "trialing", "past_due"]);

/** A completed Checkout must also have collected payment before granting access. */
export function checkoutSessionIsFunded(session: Pick<Stripe.Checkout.Session, "status" | "payment_status">): boolean {
  return session.status === "complete" && (session.payment_status === "paid" || session.payment_status === "no_payment_required");
}

export type SubscriptionPlan = "pro" | "team" | "business";

/** The plan a subscription's metadata names. Pro is sold today; Team and Business are legacy. */
export function subscriptionPlanId(requestedPlan: string | null | undefined): SubscriptionPlan {
  if (requestedPlan === "pro") return "pro";
  return requestedPlan === "business" ? "business" : "team";
}

/**
 * The plan an org holds given its subscription status. When the subscription
 * lapses the org falls back to what it owns outright: the HIPAA AI Kit if it
 * ever bought it, otherwise Free.
 */
export function planForSubscription(
  status: string | null | undefined,
  requestedPlan: string | null | undefined,
  ownsKit = false,
): SubscriptionPlan | "hipaa_kit" | "free" {
  if (!status || !PAID_SUBSCRIPTION_STATUSES.has(status)) return ownsKit ? "hipaa_kit" : "free";
  return subscriptionPlanId(requestedPlan);
}
