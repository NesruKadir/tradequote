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
          Payment received. Your subscription should show here within a few seconds; refresh the page if it doesn&apos;t.
        </p>
      )}
      {status === "cancelled" && <p className="note">Checkout cancelled. Nothing was charged.</p>}
      <div className="card" style={{ marginTop: 16 }}>
        {subbed ? (
          <>
            <h2>
              {user.subStatus === "trialing" ? "Subscribed (your free trial is still running)" : user.subStatus === "past_due" ? "Payment failed" : "You're subscribed"}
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
              TradeQuote is {PRICE_LABEL} with no limit on quotes. You can cancel any time.
              {left > 2 && " If you subscribe now, the first charge waits until your trial ends."}
            </p>
            <form action="/api/billing/checkout" method="post" className="btns">
              <button className="go" type="submit" style={{ fontSize: 17, minHeight: 52 }}>
                Subscribe for {PRICE_LABEL}
              </button>
            </form>
            <p className="note">Secure checkout by Stripe.</p>
          </>
        )}
      </div>
    </div>
  );
}
