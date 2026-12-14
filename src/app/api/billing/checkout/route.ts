import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { appUrl, stripe } from "@/lib/stripe";
import { isSubscribed } from "@/lib/billing";

// Form POST from the billing page -> redirect to Stripe Checkout.
export async function POST() {
  const user = await getUser();
  if (!user) return NextResponse.redirect(`${appUrl()}/login`, 303);
  if (isSubscribed(user)) return NextResponse.redirect(`${appUrl()}/app/billing`, 303);
  if (!process.env.STRIPE_PRICE_ID) return NextResponse.json({ error: "STRIPE_PRICE_ID is not set" }, { status: 500 });

  let customerId = user.stripeCustomerId;
  if (!customerId) {
    const c = await stripe().customers.create({
      email: user.email,
      name: user.bizName || undefined,
      metadata: { userId: user.id },
    });
    customerId = c.id;
    await db.user.update({ where: { id: user.id }, data: { stripeCustomerId: customerId } });
  }

  // Keep the rest of their free trial if they subscribe early (Stripe needs 48h+).
  const trialEnd = Math.floor(user.trialEndsAt.getTime() / 1000);
  const keepTrial = user.trialEndsAt.getTime() - Date.now() > 2.1 * 864e5;

  const session = await stripe().checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    client_reference_id: user.id,
    line_items: [{ price: process.env.STRIPE_PRICE_ID, quantity: 1 }],
    allow_promotion_codes: true,
    subscription_data: { metadata: { userId: user.id }, ...(keepTrial ? { trial_end: trialEnd } : {}) },
    success_url: `${appUrl()}/app/billing?status=success`,
    cancel_url: `${appUrl()}/app/billing?status=cancelled`,
  });
  return NextResponse.redirect(session.url!, 303);
}
