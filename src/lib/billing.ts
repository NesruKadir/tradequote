import type { User } from "@prisma/client";

const PAID = new Set(["active", "trialing", "past_due"]);

export function trialDaysLeft(u: Pick<User, "trialEndsAt">) {
  return Math.max(0, Math.ceil((u.trialEndsAt.getTime() - Date.now()) / 864e5));
}

export function isSubscribed(u: Pick<User, "subStatus">) {
  return !!u.subStatus && PAID.has(u.subStatus);
}

/** Can this user use the app right now? */
export function hasAccess(u: Pick<User, "subStatus" | "trialEndsAt">) {
  return isSubscribed(u) || u.trialEndsAt > new Date();
}

export const PRICE_LABEL = process.env.PLAN_PRICE_LABEL || "$19/month";
export const TRIAL_DAYS = Number(process.env.TRIAL_DAYS || 14);
