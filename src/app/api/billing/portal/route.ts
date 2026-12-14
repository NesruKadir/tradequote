import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { appUrl, stripe } from "@/lib/stripe";

export async function POST() {
  const user = await getUser();
  if (!user) return NextResponse.redirect(`${appUrl()}/login`, 303);
  if (!user.stripeCustomerId) return NextResponse.redirect(`${appUrl()}/app/billing`, 303);
  const s = await stripe().billingPortal.sessions.create({
    customer: user.stripeCustomerId,
    return_url: `${appUrl()}/app/billing`,
  });
  return NextResponse.redirect(s.url, 303);
}
