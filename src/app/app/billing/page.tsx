import { requireUser } from "@/lib/auth";
import { PRICE_LABEL, isSubscribed, trialDaysLeft } from "@/lib/billing";
import { fmtDate } from "@/lib/quote";

export const metadata = { title: "Billing" };

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const user = await requireUser();
  const { status } = await searchParams;
  const subbed = isSubscribed(user);
  const left = trialDaysLeft(user);
  return (
    <div style={{ maxWidth: 640 }}>
      <h1 style={{ fontSize: 34 }}>Billing</h1>
      {status === "success" && !subbed && (
        <p className="ok" role="status">
          Payment received — your subscription will show here in a few seconds. Refresh if it doesn&apos;t.
        </p>
      )}
      {status === "cancelled" && <p className="note">Checkout cancelled. Nothing was charged.</p>}
      <div className="card" style={{ marginTop: 16 }}>
        {subbed ? (
          <>
            <h2>
              {user.subStatus === "trialing" ? "Subscribed — still in your free trial" : user.subStatus === "past_due" ? "Payment failed" : "You're subscribed"}
            </h2>
            <p style={{ margin: 0 }}>
              Plan: {PRICE_LABEL}.{" "}
              {user.currentPeriodEnd &&
                (user.cancelAtPeriodEnd
                  ? `Cancels on ${fmtDate(user.currentPeriodEnd)}.`
                  : `${user.subStatus === "trialing" ? "First charge" : "Renews"} on ${fmtDate(user.currentPeriodEnd)}.`)}
            </p>
            <form action="/api/billing/portal" method="post" className="btns">
              <button className="pri" type="submit">
                Manage card, invoices or cancel
              </button>
            </form>
          </>
        ) : (
          <>
            <h2>{left > 0 ? `${left} day${left === 1 ? "" : "s"} left in your free trial` : "Your free trial has ended"}</h2>
            <p style={{ margin: 0 }}>
              Keep unlimited quotes, AI drafting and follow-up reminders for {PRICE_LABEL}. Cancel any time.
              {left > 2 && " Subscribing now won't cut your trial short — you're charged when it ends."}
            </p>
            <form action="/api/billing/checkout" method="post" className="btns">
              <button className="go" type="submit" style={{ fontSize: 17, minHeight: 52 }}>
                Subscribe — {PRICE_LABEL}
              </button>
            </form>
            <p className="note">Secure checkout by Stripe.</p>
          </>
        )}
      </div>
    </div>
  );
}
