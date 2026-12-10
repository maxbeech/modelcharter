import Link from "next/link";
import { ensureOrg } from "@/lib/workspace";
import { isStripeConfigured, planAvailable } from "@/lib/stripe";
import { KIT, PRO, isPaidPlan, isProPlan, planLabel } from "@/lib/site";
import { CheckoutForm } from "@/components/CheckoutForm";

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ already?: string; portal?: string }> }) {
  const org = await ensureOrg();
  if (!org) return null;
  const { already, portal } = await searchParams;
  const pro = isProPlan(org.plan);
  const ownsKit = isPaidPlan(org.plan);
  // Subscribers (Pro, and the legacy Team and Business plans) manage billing in the Stripe portal.
  const subscriber = pro || org.plan === "team" || org.plan === "business";
  const proAvailable = planAvailable(PRO.id);
  const kitAvailable = planAvailable(KIT.id);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-ink">Billing</h2>
          <p className="mt-1 text-sm text-ink-soft">You&apos;re on <span className="font-semibold text-ink">{planLabel(org.plan)}</span>.</p>
        </div>
        {subscriber && isStripeConfigured() && org.stripe_customer_id && (
          <form action="/api/stripe/portal" method="post">
            <button type="submit" className="rounded-full border border-line-strong px-4 py-2 text-sm font-medium text-ink-soft transition-colors hover:border-ink-faint hover:bg-paper">Manage subscription</button>
          </form>
        )}
      </div>

      {already && ownsKit && (
        <p className="mt-5 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-inset ring-emerald-100">You already have that plan, so there&apos;s nothing to pay.</p>
      )}
      {portal === "failed" && (
        <p className="mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-inset ring-red-100">The billing portal did not open. Try again in a moment.</p>
      )}

      <div className="mt-7 grid max-w-4xl gap-5 md:grid-cols-2">
        <PlanCard title={PRO.name} owned={pro} price={`$${PRO.price}`} cadence={`a ${PRO.cadence}`} blurb={PRO.blurb} features={PRO.features} featured>
          {pro ? (
            <Link href="/dashboard/vendors" className="rounded-full bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800">Open vendors</Link>
          ) : (
            <>
              <CheckoutForm plan={PRO.id} label={`Start ${PRO.name} for $${PRO.price} a month`} disabled={!proAvailable} />
              <p className="mt-2 text-center text-xs text-ink-faint">{proAvailable ? "Billed monthly through Stripe. Cancel any time." : "Checkout isn't switched on yet. You won't be charged."}</p>
            </>
          )}
        </PlanCard>

        <PlanCard title={KIT.name} owned={ownsKit} price={`$${KIT.price}`} cadence={KIT.cadence} blurb={KIT.blurb} features={KIT.features}>
          {ownsKit ? (
            <div className="flex flex-wrap gap-3">
              <Link href="/dashboard/evidence" className="rounded-full bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800">Open your evidence pack</Link>
              <Link href="/dashboard/attestations" className="rounded-full border border-line-strong px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-paper">Send sign-off links</Link>
            </div>
          ) : (
            <>
              <CheckoutForm plan={KIT.id} label={`Get the kit for $${KIT.price}`} disabled={!kitAvailable} />
              <p className="mt-2 text-center text-xs text-ink-faint">{kitAvailable ? "Paid once by card through Stripe. No subscription." : "Checkout isn't switched on yet. You won't be charged."}</p>
            </>
          )}
        </PlanCard>
      </div>
      {pro && <p className="mt-4 text-xs text-ink-faint">{PRO.name} includes everything in the {KIT.name}.</p>}
    </div>
  );
}

function PlanCard({ title, owned, price, cadence, blurb, features, featured = false, children }: { title: string; owned: boolean; price: string; cadence: string; blurb: string; features: readonly string[]; featured?: boolean; children: React.ReactNode }) {
  return (
    <div className={`flex flex-col rounded-2xl bg-white p-6 ${featured ? "border-2 border-brand-600" : "border border-line"}`}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
        {owned && <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200">{featured ? "Active" : "Owned"}</span>}
      </div>
      {!owned && <p className="mt-1 font-display text-3xl font-semibold text-ink">{price}<span className="text-sm font-normal text-ink-faint"> {cadence}</span></p>}
      <p className="mt-2 text-sm text-ink-soft">{blurb}</p>
      <ul className="mt-4 flex-1 space-y-1.5 text-sm text-ink-soft">{features.map((f) => <li key={f} className="flex gap-2"><span className="text-brand-600">·</span>{f}</li>)}</ul>
      <div className="mt-5">{children}</div>
    </div>
  );
}
