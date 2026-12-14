import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { apiUser, bad, ownQuote } from "@/lib/api";
import { ItemsSchema } from "@/lib/quote";

const Patch = z
  .object({
    customerName: z.string().max(200),
    customerContact: z.string().max(200),
    address: z.string().max(300),
    description: z.string().max(4000),
    scope: z.string().max(4000),
    notes: z.string().max(4000),
    items: ItemsSchema,
    taxPct: z.number().min(0).max(50),
  })
  .partial();

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, res } = await apiUser();
  if (res) return res;
  const { id } = await params;
  const q = await ownQuote(user.id, id);
  if (!q) return bad("Quote not found", 404);
  const body = Patch.safeParse(await req.json().catch(() => null));
  if (!body.success) return bad("Some fields are not valid: " + body.error.issues[0].message);
  const updated = await db.quote.update({ where: { id: q.id }, data: body.data });
  return NextResponse.json({ ok: true, updatedAt: updated.updatedAt });
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, res } = await apiUser();
  if (res) return res;
  const { id } = await params;
  const { count } = await db.quote.deleteMany({ where: { id, userId: user.id } });
  if (!count) return bad("Quote not found", 404);
  return NextResponse.json({ ok: true });
}
