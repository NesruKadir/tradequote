import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { apiUser, bad, ownQuote } from "@/lib/api";
import { AiLimitError, chargeAi, draftFollowUp } from "@/lib/ai";
import { fmtDate, money, totals, type Item } from "@/lib/quote";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, res } = await apiUser();
  if (res) return res;
  const { id } = await params;
  const q = await ownQuote(user.id, id);
  if (!q || !q.sentAt) return bad("Quote not found", 404);
  const t = totals(q.items as Item[], q.taxPct);
  const fallback = `Hi ${q.customerName.split(" ")[0] || "there"}, just checking you got the quote I sent on ${fmtDate(q.sentAt)} for ${money(t.total, q.currency)}. Happy to answer any questions or adjust anything. Let me know if you'd like to get it booked in.${user.bizName ? ` Thanks, ${user.bizName}` : ""}`;
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ text: fallback, fallback: true });
  try {
    await chargeAi(user);
    const text = await draftFollowUp({
      bizName: user.bizName,
      customerFirstName: q.customerName.split(" ")[0],
      quoteNumber: q.number,
      sentOn: fmtDate(q.sentAt),
      total: money(t.total, q.currency),
      job: (q.scope || q.description).slice(0, 1500),
      followupNumber: q.followups + 1,
    });
    return NextResponse.json({ text: text || fallback });
  } catch (e) {
    if (!(e instanceof AiLimitError) && !(e instanceof Anthropic.APIError)) console.error("followup draft failed", e);
    return NextResponse.json({ text: fallback, fallback: true });
  }
}
