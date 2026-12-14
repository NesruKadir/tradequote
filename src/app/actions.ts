"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomBytes } from "crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession, hashPassword, requireUser, verifyPassword } from "@/lib/auth";
import { TRIAL_DAYS, hasAccess } from "@/lib/billing";

export type FormState = { error?: string; ok?: string; email?: string; bizName?: string } | undefined;

const Creds = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(200),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
});

export async function signup(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") || "");
  const bizName = String(form.get("bizName") || "").trim().slice(0, 120);
  const p = Creds.safeParse({ email, password: form.get("password") });
  if (!p.success) return { error: p.error.issues[0].message, email, bizName };
  const exists = await db.user.findUnique({ where: { email: p.data.email } });
  if (exists) return { error: "An account with that email already exists. Log in instead.", email, bizName };
  const user = await db.user.create({
    data: {
      email: p.data.email,
      passwordHash: await hashPassword(p.data.password),
      trialEndsAt: new Date(Date.now() + TRIAL_DAYS * 864e5),
      bizName,
    },
  });
  await createSession(user.id);
  redirect("/app/settings?welcome=1");
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") || "");
  const p = Creds.safeParse({ email, password: form.get("password") });
  if (!p.success) return { error: "Wrong email or password.", email };
  const user = await db.user.findUnique({ where: { email: p.data.email } });
  if (!user || !(await verifyPassword(p.data.password, user.passwordHash))) return { error: "Wrong email or password.", email };
  await createSession(user.id);
  redirect("/app");
}

export async function logout() {
  await destroySession();
  redirect("/");
}

const Settings = z.object({
  bizName: z.string().trim().max(120),
  bizContact: z.string().trim().max(200),
  laborRate: z.coerce.number().min(0).max(10000),
  markupPct: z.coerce.number().min(0).max(500),
  taxPct: z.coerce.number().min(0).max(50),
  currency: z.string().trim().min(1, "Set a currency symbol").max(4),
  terms: z.string().trim().max(2000),
  followDays: z.coerce.number().int().min(1).max(60),
  validDays: z.coerce.number().int().min(1).max(365),
});

export async function saveSettings(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const p = Settings.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: p.error.issues[0].message };
  await db.user.update({ where: { id: user.id }, data: p.data });
  revalidatePath("/app", "layout");
  return { ok: "Saved." };
}

export async function newQuote() {
  const user = await requireUser();
  if (!hasAccess(user)) redirect("/app/billing");
  // Retry on the rare race where two tabs grab the same number.
  for (let attempt = 0; attempt < 3; attempt++) {
    const last = await db.quote.findFirst({ where: { userId: user.id }, orderBy: { number: "desc" }, select: { number: true } });
    try {
      const q = await db.quote.create({
        data: {
          userId: user.id,
          number: (last?.number ?? 1000) + 1,
          taxPct: user.taxPct,
          currency: user.currency,
          publicToken: randomBytes(18).toString("base64url"),
        },
      });
      redirect(`/app/quotes/${q.id}`);
    } catch (e) {
      if ((e as { code?: string }).code !== "P2002") throw e;
    }
  }
  throw new Error("Could not create quote");
}
