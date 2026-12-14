import "server-only";
import { NextResponse } from "next/server";
import { getUser, type AppUser } from "./auth";
import { hasAccess } from "./billing";
import { db } from "./db";

type Ok = { user: AppUser; res?: undefined };
type Fail = { user?: undefined; res: NextResponse };

/** Signed-in user with an active trial or subscription, or an error response. */
export async function apiUser(): Promise<Ok | Fail> {
  const user = await getUser();
  if (!user) return { res: NextResponse.json({ error: "Please log in again." }, { status: 401 }) };
  if (!hasAccess(user))
    return { res: NextResponse.json({ error: "Your trial has ended. Subscribe to keep going." }, { status: 402 }) };
  return { user };
}

export async function ownQuote(userId: string, id: string) {
  return db.quote.findFirst({ where: { id, userId } });
}

export const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
