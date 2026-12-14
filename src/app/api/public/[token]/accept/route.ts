import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

const Body = z.object({ name: z.string().trim().min(2, "Type your name to accept.").max(120) });

export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: body.error.issues[0].message }, { status: 400 });
  const q = await db.quote.findUnique({ where: { publicToken: token } });
  if (!q || q.status === "draft") return NextResponse.json({ error: "This quote isn't available." }, { status: 404 });
  if (q.status === "lost") return NextResponse.json({ error: "This quote is closed. Please contact the business." }, { status: 409 });
  if (q.acceptedAt) return NextResponse.json({ ok: true });
  await db.quote.update({
    where: { id: q.id },
    data: { acceptedAt: new Date(), acceptedName: body.data.name, status: "won", closedAt: new Date() },
  });
  return NextResponse.json({ ok: true });
}
