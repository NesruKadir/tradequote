import "server-only";
import type Stripe from "stripe";
import { db } from "./db";
import { stripe } from "./stripe";

/** Copy a subscription's state onto the user who owns its customer. */
export async function syncSubscription(sub: Stripe.Subscription) {
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const periodEnd = sub.items.data[0]?.current_period_end;
  await db.user.updateMany({
    where: { stripeCustomerId: customerId },
    data: {
      subscriptionId: sub.id,
      subStatus: sub.status,
      cancelAtPeriodEnd: sub.cancel_at_period_end,
      currentPeriodEnd: periodEnd ? new Date(periodEnd * 1000) : null,
    },
  });
}

export async function syncCheckout(session: Stripe.Checkout.Session) {
  const userId = session.client_reference_id;
  const customerId = typeof session.customer === "string" ? session.customer : session.customer?.id;
  if (userId && customerId) {
    await db.user.updateMany({ where: { id: userId, stripeCustomerId: null }, data: { stripeCustomerId: customerId } });
  }
  const subId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
  if (subId) await syncSubscription(await stripe().subscriptions.retrieve(subId));
}
