import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { apiUser, bad, ownQuote } from "@/lib/api";

const Body = z.object({ action: z.enum(["send", "won", "lost", "reopen", "followed_up"]) });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, res } = await apiUser();
  if (res) return res;
  const { id } = await params;
  const q = await ownQuote(user.id, id);
  if (!q) return bad("Quote not found", 404);
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return bad("Unknown action");
  const now = new Date();
  const data = (() => {
    switch (body.data.action) {
      case "send":
        if (!q.customerName.trim()) return null;
        return q.status === "draft" ? { status: "sent", sentAt: now } : {};
      case "won":
      case "lost":
        return { status: body.data.action, closedAt: now };
      case "reopen":
        return { status: "sent", closedAt: null, sentAt: q.sentAt ?? now };
      case "followed_up":
        return { followups: q.followups + 1, lastFollowAt: now };
    }
  })();
  if (!data) return bad("Add the customer's name before sending.");
  await db.quote.update({ where: { id: q.id }, data });
  return NextResponse.json({ ok: true });
}
